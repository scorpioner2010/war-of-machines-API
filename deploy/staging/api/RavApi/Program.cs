using System;
using System.Diagnostics;
using System.Globalization;
using System.IO;
using System.Linq;
using System.Net;
using System.Security.Claims;
using System.Security.Cryptography.X509Certificates;
using System.Text.Json;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.DataProtection;
using Microsoft.AspNetCore.HttpOverrides;
using Microsoft.AspNetCore.RateLimiting;
using Microsoft.AspNetCore.Routing;
using Microsoft.EntityFrameworkCore;
using Microsoft.IdentityModel.Tokens;
using System.Threading.RateLimiting;
using RavApi.Data;
using RavApi.Infrastructure;
using RavApi.Logging; // our in-memory log store (with Seq + GetSince)

LocalEnvFileLoader.TryLoad(Directory.GetCurrentDirectory());

string runtimeWebRoot = Path.Combine(AppContext.BaseDirectory, "wwwroot");
var builder = WebApplication.CreateBuilder(new WebApplicationOptions
{
    Args = args,
    WebRootPath = Directory.Exists(runtimeWebRoot) ? runtimeWebRoot : null
});

// Docker Compose secrets are mounted as files whose names are configuration keys.
// Add this provider last so mounted secrets override JSON/environment placeholders.
if (Directory.Exists("/run/secrets"))
{
    builder.Configuration.AddKeyPerFile("/run/secrets", optional: true);
}

var dataProtectionKeyDirectory = builder.Configuration["DataProtection:KeyDirectory"];
if (!string.IsNullOrWhiteSpace(dataProtectionKeyDirectory))
{
    var dataProtectionBuilder = builder.Services.AddDataProtection()
        .PersistKeysToFileSystem(new DirectoryInfo(dataProtectionKeyDirectory));
    var certificatePath = builder.Configuration["DataProtection:CertificatePath"];
    var certificatePassword = builder.Configuration["DataProtection:CertificatePassword"]?.TrimEnd((char)13, (char)10);

    if (builder.Environment.IsProduction() &&
        (string.IsNullOrWhiteSpace(certificatePath) ||
         string.IsNullOrWhiteSpace(certificatePassword) ||
         !File.Exists(certificatePath)))
    {
        throw new InvalidOperationException("Production Data Protection keys require a configured encryption certificate and password.");
    }

    if (!string.IsNullOrWhiteSpace(certificatePath) &&
        !string.IsNullOrWhiteSpace(certificatePassword))
    {
        X509Certificate2 certificate = X509CertificateLoader.LoadPkcs12FromFile(
            certificatePath,
            certificatePassword,
            X509KeyStorageFlags.EphemeralKeySet);
        if (!certificate.HasPrivateKey)
        {
            throw new InvalidOperationException("The Data Protection certificate must include its private key.");
        }

        dataProtectionBuilder.ProtectKeysWithCertificate(certificate);
    }
}

builder.WebHost.ConfigureKestrel(options =>
{
    options.Limits.MaxRequestBodySize = 256 * 1024;
});

// ---------- DB ----------
var databaseConnectionString = DatabaseConnectionStringFactory.Resolve(builder.Configuration);
var databaseTlsServerName = builder.Configuration["RAV_DATABASE_TLS_SERVER_NAME"];
if (!string.IsNullOrWhiteSpace(builder.Configuration["RAV_DATABASE_TUNNEL_LOCAL_PORT"])
    && !string.Equals(databaseTlsServerName, "postgres", StringComparison.Ordinal))
{
    throw new InvalidOperationException("The Local API SSH tunnel requires the verified PostgreSQL TLS name 'postgres'.");
}

builder.Services.AddDbContext<AppDbContext>(opts =>
{
    opts.UseNpgsql(
        databaseConnectionString,
        npgsqlOptions =>
        {
            npgsqlOptions.EnableRetryOnFailure(
                maxRetryCount: 5,
                maxRetryDelay: TimeSpan.FromSeconds(10),
                errorCodesToAdd: null);

            if (!string.IsNullOrWhiteSpace(databaseTlsServerName))
            {
                npgsqlOptions.ConfigureDataSource(dataSource =>
                    dataSource.UseSslClientAuthenticationOptionsCallback(options => options.TargetHost = databaseTlsServerName));
            }
        });
});

// ---------- Controllers + JSON (camelCase) ----------
builder.Services
    .AddControllers()
    .AddJsonOptions(o =>
    {
        o.JsonSerializerOptions.PropertyNamingPolicy = JsonNamingPolicy.CamelCase;
        o.JsonSerializerOptions.DictionaryKeyPolicy = JsonNamingPolicy.CamelCase;
        o.JsonSerializerOptions.DefaultIgnoreCondition = System.Text.Json.Serialization.JsonIgnoreCondition.WhenWritingNull;
    });

// ---------- CORS ----------
builder.Services.AddCors(opts =>
{
    string[] allowedOrigins = builder.Configuration
        .GetSection("Cors:AllowedOrigins")
        .Get<string[]>() ?? Array.Empty<string>();

    opts.AddPolicy("client", policy =>
    {
        if (allowedOrigins.Length > 0)
        {
            policy.WithOrigins(allowedOrigins)
                .AllowAnyHeader()
                .AllowAnyMethod();
        }
    });
});

// ---------- Request handling ----------
builder.Services.AddProblemDetails();
builder.Services.AddExceptionHandler<RavApi.Infrastructure.ApiExceptionHandler>();
builder.Services.AddHttpContextAccessor();

builder.Services.Configure<ForwardedHeadersOptions>(options =>
{
    options.ForwardedHeaders = ForwardedHeaders.XForwardedFor | ForwardedHeaders.XForwardedProto;
    options.KnownIPNetworks.Clear();
    options.KnownProxies.Clear();

    string[] configuredProxies = builder.Configuration
        .GetSection("ForwardedHeaders:KnownProxies")
        .Get<string[]>() ?? Array.Empty<string>();

    foreach (string configuredProxy in configuredProxies)
    {
        if (IPAddress.TryParse(configuredProxy, out IPAddress? address))
        {
            options.KnownProxies.Add(address);
        }
    }
});

builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;
    options.AddPolicy("auth", context => RateLimitPartition.GetFixedWindowLimiter(
        GetRateLimitPartition(context),
        _ => new FixedWindowRateLimiterOptions
        {
            PermitLimit = 10,
            Window = TimeSpan.FromMinutes(1),
            QueueLimit = 0,
            AutoReplenishment = true
        }));
});

// ---------- Swagger ----------
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

// ---------- JWT ----------
string? jwtKey = builder.Configuration["Jwt:Key"];
string? jwtIssuer = builder.Configuration["Jwt:Issuer"];
string? jwtAudience = builder.Configuration["Jwt:Audience"];
if (string.IsNullOrWhiteSpace(jwtKey) || jwtKey.Length < 32)
{
    throw new InvalidOperationException("JWT signing key is not configured or is too short.");
}

if (string.IsNullOrWhiteSpace(jwtIssuer) || string.IsNullOrWhiteSpace(jwtAudience))
{
    throw new InvalidOperationException("JWT issuer and audience must be configured.");
}

var signingKey = new SymmetricSecurityKey(System.Text.Encoding.UTF8.GetBytes(jwtKey));

builder.Services
    .AddAuthentication(o =>
    {
        o.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;
        o.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
    })
    .AddJwtBearer(o =>
    {
        o.RequireHttpsMetadata = true;
        o.SaveToken = false;
        o.Events = new JwtBearerEvents
        {
            OnMessageReceived = context =>
            {
                if (!context.Request.Headers.ContainsKey("Authorization")
                    && context.Request.Cookies.TryGetValue("rav_access", out string? websiteToken))
                {
                    context.Token = websiteToken;
                }

                return Task.CompletedTask;
            },
            OnAuthenticationFailed = context =>
            {
                string reason = context.Exception is SecurityTokenExpiredException
                    ? "jwt_expired"
                    : "jwt_validation_failed_" + context.Exception.GetType().Name;
                RecordAuthenticationDiagnostic(context.HttpContext, reason);
                return Task.CompletedTask;
            },
            OnTokenValidated = async context =>
            {
                string? sessionIdValue = context.Principal?.FindFirst("sid")?.Value;
                if (!Guid.TryParse(sessionIdValue, out Guid sessionId))
                {
                    RecordAuthenticationDiagnostic(context.HttpContext, "session_claim_missing");
                    context.Fail("Session claim is missing.");
                    return;
                }

                if (!int.TryParse(
                        context.Principal?.FindFirstValue(ClaimTypes.NameIdentifier),
                        out int tokenUserId))
                {
                    RecordAuthenticationDiagnostic(context.HttpContext, "user_claim_missing");
                    context.Fail("User claim is missing.");
                    return;
                }

                var db = context.HttpContext.RequestServices.GetRequiredService<AppDbContext>();
                DateTimeOffset now = DateTimeOffset.UtcNow;
                var sessionState = await db.UserSessions
                    .AsNoTracking()
                    .Where(session => session.Id == sessionId && session.UserId == tokenUserId)
                    .Join(
                        db.Players.AsNoTracking(),
                        session => session.UserId,
                        player => player.Id,
                        (session, player) => new
                        {
                            session.RevokedAtUtc,
                            session.ExpiresAtUtc,
                            player.IsAdmin
                        })
                    .SingleOrDefaultAsync(context.HttpContext.RequestAborted);
                if (sessionState == null
                    || sessionState.RevokedAtUtc != null
                    || sessionState.ExpiresAtUtc <= now)
                {
                    RecordAuthenticationDiagnostic(context.HttpContext, "server_session_inactive_or_expired");
                    context.Fail("Session is revoked or expired.");
                    return;
                }

                ClaimsIdentity? identity = context.Principal?.Identity as ClaimsIdentity;
                if (identity == null)
                {
                    RecordAuthenticationDiagnostic(context.HttpContext, "authenticated_identity_missing");
                    context.Fail("Authenticated identity is missing.");
                    return;
                }

                // Apply role changes immediately, even when a browser still holds an older JWT.
                string roleClaimType = identity.RoleClaimType;
                foreach (Claim roleClaim in identity.FindAll(roleClaimType).ToArray())
                {
                    identity.RemoveClaim(roleClaim);
                }

                identity.AddClaim(new Claim(roleClaimType, sessionState.IsAdmin ? "admin" : "user"));
            }
        };
        o.TokenValidationParameters = new TokenValidationParameters
        {
            ValidateIssuer = true,
            ValidIssuer = jwtIssuer,
            ValidateAudience = true,
            ValidAudience = jwtAudience,
            ValidateLifetime = true,
            ValidateIssuerSigningKey = true,
            IssuerSigningKey = signingKey,
            ClockSkew = TimeSpan.FromSeconds(30)
        };
    })
    .AddScheme<Microsoft.AspNetCore.Authentication.AuthenticationSchemeOptions, DedicatedServerAuthenticationHandler>(
        DedicatedServerAuthenticationHandler.SchemeName,
        _ => { });

builder.Services.AddAuthorization(options =>
{
    options.AddPolicy("admin", policy => policy
        .RequireAuthenticatedUser()
        .RequireRole("admin"));
    options.AddPolicy("dedicatedServer", policy => policy
        .AddAuthenticationSchemes(DedicatedServerAuthenticationHandler.SchemeName)
        .RequireAuthenticatedUser()
        .RequireClaim(DedicatedServerAuthenticationHandler.ServerIdClaim));
});
builder.Services.AddAntiforgery(options =>
{
    options.HeaderName = "X-RAV-CSRF";
    options.Cookie.Name = "rav_csrf";
    options.Cookie.HttpOnly = true;
    options.Cookie.SameSite = SameSiteMode.Strict;
    options.Cookie.SecurePolicy = CookieSecurePolicy.SameAsRequest;
});
builder.Services.AddScoped<DedicatedServerCredentialValidator>();
builder.Services.AddSingleton<JwtTokenService>();

// ❌ no global logging providers (only explicit events we add ourselves)

var app = builder.Build();
string apiInstanceId = Guid.NewGuid().ToString("N");

// Keep request diagnostics focused on match/profile traffic and all non-health failures.
// IDs are accepted only as GUIDs; authorization headers, query strings and bodies are never logged.
app.Use(async (context, next) =>
{
    bool isHealth = context.Request.Path.StartsWithSegments("/health");
    bool isMatchRequest = context.Request.Path.StartsWithSegments("/matches");
    bool isProfileRequest = context.Request.Path.Equals("/players/me", StringComparison.OrdinalIgnoreCase)
                            || context.Request.Path.StartsWithSegments("/players/me/");
    string requestId = Guid.TryParse(context.Request.Headers["X-RAV-Request-Id"].ToString(), out Guid suppliedRequestId)
        ? suppliedRequestId.ToString("N")
        : context.TraceIdentifier;
    string flowId = Guid.TryParse(context.Request.Headers["X-RAV-Flow-Id"].ToString(), out Guid suppliedFlowId)
        ? suppliedFlowId.ToString("N")
        : "-";
    Stopwatch stopwatch = Stopwatch.StartNew();

    await next();

    stopwatch.Stop();
    int statusCode = context.Response.StatusCode;
    if (!isMatchRequest && !isProfileRequest && (statusCode < 400 || isHealth))
    {
        return;
    }

    string route = context.GetEndpoint() is RouteEndpoint routeEndpoint
        ? routeEndpoint.RoutePattern.RawText ?? "unknown"
        : "unmatched";
    string matchId = context.Request.RouteValues.TryGetValue("matchId", out object? routeMatchId)
        ? Convert.ToString(routeMatchId, CultureInfo.InvariantCulture) ?? "-"
        : "-";
    LogLevel level = statusCode >= 500
        ? LogLevel.Error
        : statusCode >= 400
            ? LogLevel.Warning
            : LogLevel.Information;
    string message = string.Create(
        CultureInfo.InvariantCulture,
        $"request_completed api_instance_id={apiInstanceId} request_id={requestId} flow_id={flowId} trace_id={context.TraceIdentifier} method={context.Request.Method} route={route} match_id={matchId} status={statusCode} duration_ms={stopwatch.ElapsedMilliseconds}");

    app.Logger.Log(level, "{RequestDiagnostic}", message);
    InMemoryLogStore.Add(new LogEvent
    {
        Timestamp = DateTimeOffset.UtcNow,
        Level = level,
        Category = "RavApi.RequestDiagnostics",
        Message = message
    });
});

app.UseExceptionHandler();
app.UseForwardedHeaders();

// The browser catalog route shares its path with the legacy JSON catalog API.
// Serve the SPA document only for HTML navigation requests; JSON clients keep the API contract.
app.Use(async (context, next) =>
{
    bool isCatalogPage = string.Equals(context.Request.Path.Value, "/vehicles", StringComparison.OrdinalIgnoreCase)
        || string.Equals(context.Request.Path.Value, "/vehicles/", StringComparison.OrdinalIgnoreCase);
    bool isDocumentRequest = HttpMethods.IsGet(context.Request.Method) || HttpMethods.IsHead(context.Request.Method);
    bool acceptsHtml = context.Request.Headers["Accept"].ToString()
        .Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries)
        .Any(value => string.Equals(value.Split(';', 2)[0].Trim(), "text/html", StringComparison.OrdinalIgnoreCase));

    if (isCatalogPage && isDocumentRequest && acceptsHtml)
    {
        context.Request.Path = "/index.html";
    }

    await next();
});

// ---------- Static files (wwwroot) ----------
app.UseDefaultFiles();
app.UseStaticFiles();

// Rewrite browser document requests before endpoint routing so /vehicles can resolve
// to the SPA document while JSON requests continue to select the API controller.
app.UseRouting();
app.UseCors("client");
app.UseRateLimiter();

// ---------- Swagger UI ----------
if (app.Environment.IsDevelopment() || app.Configuration.GetValue<bool>("Swagger:Enabled"))
{
    app.UseSwagger();
    app.UseSwaggerUI(c =>
    {
        c.SwaggerEndpoint("/swagger/v1/swagger.json", "RAV API v1");
        c.RoutePrefix = "swagger";
    });
}

app.UseAuthentication();

// Validate after authentication so antiforgery tokens are checked against the same
// principal that received them from GET /auth/web/csrf. Website cookies stay HttpOnly
// and SameSite=Strict, and every unsafe cookie-authenticated request remains protected.
app.Use(async (context, next) =>
{
    bool isUnsafeMethod = !HttpMethods.IsGet(context.Request.Method)
        && !HttpMethods.IsHead(context.Request.Method)
        && !HttpMethods.IsOptions(context.Request.Method)
        && !HttpMethods.IsTrace(context.Request.Method);
    bool hasWebsiteSessionCookie = context.Request.Cookies.ContainsKey("rav_access")
        || context.Request.Cookies.ContainsKey("rav_refresh");

    if (isUnsafeMethod && hasWebsiteSessionCookie)
    {
        var antiforgery = context.RequestServices.GetRequiredService<Microsoft.AspNetCore.Antiforgery.IAntiforgery>();
        try
        {
            await antiforgery.ValidateRequestAsync(context);
        }
        catch (Microsoft.AspNetCore.Antiforgery.AntiforgeryValidationException)
        {
            context.Response.StatusCode = StatusCodes.Status400BadRequest;
            await context.Response.WriteAsJsonAsync(new { message = "Invalid anti-forgery token." });
            return;
        }
    }

    await next();
});

app.UseAuthorization();

app.MapControllers();
app.MapFallbackToFile("index.html");

app.MapGet("/health/live", () => Results.Ok(new { status = "live" }))
    .AllowAnonymous()
    .WithTags("Health");

app.MapGet("/health/ready", async (AppDbContext db, CancellationToken cancellationToken) =>
{
    try
    {
        if (await db.Database.CanConnectAsync(cancellationToken))
        {
            return Results.Ok(new { status = "ready" });
        }
    }
    catch (OperationCanceledException) when (cancellationToken.IsCancellationRequested)
    {
        throw;
    }
    catch (Exception exception)
    {
        app.Logger.LogWarning(
            "Readiness probe could not connect to PostgreSQL ({ExceptionType}).",
            exception.GetType().Name);
    }

    return Results.Json(new { status = "not_ready" }, statusCode: StatusCodes.Status503ServiceUnavailable);
})
    .AllowAnonymous()
    .WithTags("Health");

// ---------- Auto-migrate + Seed (explicit minimal events) ----------
InMemoryLogStore.Add(new LogEvent { Level = Microsoft.Extensions.Logging.LogLevel.Information, Message = "Server starting..." });

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    bool applyMigrations = app.Configuration.GetValue<bool>("Database:ApplyMigrationsOnStartup");
    bool runSeed = app.Configuration.GetValue<bool>("Database:RunSeedOnStartup");
    if (applyMigrations)
    {
        db.Database.Migrate();
        InMemoryLogStore.Add(new LogEvent
        {
            Level = Microsoft.Extensions.Logging.LogLevel.Information,
            Message = "PostgreSQL database migrated."
        });
    }
    else if (app.Environment.IsDevelopment())
    {
        try
        {
            string[] pendingMigrations = db.Database.GetPendingMigrations().ToArray();
            if (pendingMigrations.Length > 0)
            {
                throw new InvalidOperationException(
                    "Local API startup blocked: rav_staging schema is behind this build by "
                    + pendingMigrations.Length.ToString(CultureInfo.InvariantCulture)
                    + " EF Core migration(s). No migrations or seed data were applied.");
            }
        }
        catch (InvalidOperationException)
        {
            throw;
        }
        catch (Exception exception)
        {
            throw new InvalidOperationException(
                "Local API startup blocked: rav_staging schema compatibility could not be verified. No migrations or seed data were applied.",
                exception);
        }
    }

    if (runSeed)
    {
        SeedData.Initialize(db, app.Configuration.GetValue<bool>("Database:SeedDevelopmentFixtures"));
        InMemoryLogStore.Add(new LogEvent { Level = Microsoft.Extensions.Logging.LogLevel.Information, Message = "Seed data ensured." });
    }
}

InMemoryLogStore.Add(new LogEvent { Level = Microsoft.Extensions.Logging.LogLevel.Information, Message = "Server started." });

// ===================== ADMIN ROUTES =====================

// /admin — minimal static HTML
app.MapGet("/admin", async context =>
{
    var webRoot = app.Environment.WebRootPath ?? Path.Combine(AppContext.BaseDirectory, "wwwroot");
    var adminIndex = Path.Combine(webRoot, "admin", "index.html");

    if (!System.IO.File.Exists(adminIndex))
    {
        context.Response.StatusCode = 404;
        await context.Response.WriteAsync("Admin UI not found. Place file at /wwwroot/admin/index.html");
        return;
    }

    context.Response.ContentType = "text/html; charset=utf-8";
    await context.Response.SendFileAsync(adminIndex);
}).RequireAuthorization("admin");

// This admin page is intentionally reachable only by its direct URL and is not linked from the public site.
app.MapGet("/admin/users", async (HttpContext context, Microsoft.AspNetCore.Authorization.IAuthorizationService authorization) =>
{
    if (context.User.Identity?.IsAuthenticated != true)
    {
        return Results.Redirect("/login?returnUrl=%2Fadmin%2Fusers");
    }

    var access = await authorization.AuthorizeAsync(context.User, resource: null, policyName: "admin");
    if (!access.Succeeded)
    {
        return Results.Forbid();
    }

    string pagePath = Path.Combine(AppContext.BaseDirectory, "AdminPages", "users.html");
    return System.IO.File.Exists(pagePath)
        ? Results.File(pagePath, "text/html; charset=utf-8")
        : Results.NotFound("Admin user page is missing from the application package.");
}).AllowAnonymous();

// /admin/logs — logs page (HTML)
app.MapGet("/admin/logs", async context =>
{
    var webRoot = app.Environment.WebRootPath ?? Path.Combine(AppContext.BaseDirectory, "wwwroot");
    var logsHtml = Path.Combine(webRoot, "admin", "logs.html");

    if (!System.IO.File.Exists(logsHtml))
    {
        context.Response.StatusCode = 404;
        await context.Response.WriteAsync("Logs UI not found. Place file at /wwwroot/admin/logs.html");
        return;
    }

    context.Response.ContentType = "text/html; charset=utf-8";
    await context.Response.SendFileAsync(logsHtml);
}).RequireAuthorization("admin");

// common JSON options
var camel = new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };

// /admin/logs/stream — SSE that sends ONLY new events since lastSeq
app.MapGet("/admin/logs/stream", async context =>
{
    context.Response.Headers["Content-Type"] = "text/event-stream";
    context.Response.Headers["Cache-Control"] = "no-cache";
    context.Response.Headers["X-Accel-Buffering"] = "no";

    var abort = context.RequestAborted;

    // 1) send an initial snapshot once
    long lastSeq = 0;
    var initial = InMemoryLogStore.GetRecent(200);
    if (initial.Count > 0)
    {
        lastSeq = initial[^1].Seq;
        var payload = JsonSerializer.Serialize(initial, camel);
        await context.Response.WriteAsync($"data: {payload}\n\n", abort);
        await context.Response.Body.FlushAsync(abort);
    }

    // 2) then stream only deltas
    try
    {
        while (!abort.IsCancellationRequested)
        {
            await Task.Delay(1000, abort);

            var delta = InMemoryLogStore.GetSince(lastSeq, 200);
            if (delta.Count > 0)
            {
                lastSeq = delta[^1].Seq;
                var payload = JsonSerializer.Serialize(delta, camel);
                await context.Response.WriteAsync($"data: {payload}\n\n", abort);
                await context.Response.Body.FlushAsync(abort);
            }
        }
    }
    catch (OperationCanceledException) { }
}).RequireAuthorization("admin");

// /admin/logs/snapshot — one-time JSON (last N)
app.MapGet("/admin/logs/snapshot", () =>
{
    var recent = InMemoryLogStore.GetRecent(200);
    return Results.Json(recent, camel);
}).RequireAuthorization("admin");

// /admin/logs/clear — clear buffer (and record the action as a new event)
app.MapPost("/admin/logs/clear", () =>
{
    InMemoryLogStore.Clear();
    InMemoryLogStore.Add(new LogEvent { Level = Microsoft.Extensions.Logging.LogLevel.Information, Message = "Log buffer cleared." });
    return Results.Ok(new { ok = true, cleared = true });
}).RequireAuthorization("admin");

app.Run();

static void RecordAuthenticationDiagnostic(HttpContext context, string reason)
{
    string requestId = Guid.TryParse(context.Request.Headers["X-RAV-Request-Id"].ToString(), out Guid suppliedRequestId)
        ? suppliedRequestId.ToString("N")
        : context.TraceIdentifier;
    string flowId = Guid.TryParse(context.Request.Headers["X-RAV-Flow-Id"].ToString(), out Guid suppliedFlowId)
        ? suppliedFlowId.ToString("N")
        : "-";
    string route = context.GetEndpoint() is RouteEndpoint routeEndpoint
        ? routeEndpoint.RoutePattern.RawText ?? "unknown"
        : "unmatched";
    string message = $"authentication_rejected route={route} reason={reason} request_id={requestId} flow_id={flowId} trace_id={context.TraceIdentifier}";
    ILogger logger = context.RequestServices.GetRequiredService<ILoggerFactory>().CreateLogger("RavApi.AuthenticationDiagnostics");
    logger.LogWarning("{AuthenticationDiagnostic}", message);
    InMemoryLogStore.Add(new LogEvent
    {
        Timestamp = DateTimeOffset.UtcNow,
        Level = LogLevel.Warning,
        Category = "RavApi.AuthenticationDiagnostics",
        Message = message
    });
}

static string GetRateLimitPartition(HttpContext context)
{
    return context.Connection.RemoteIpAddress?.ToString() ?? "unknown-client";
}
