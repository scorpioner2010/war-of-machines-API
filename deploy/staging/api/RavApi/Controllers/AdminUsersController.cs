using System.ComponentModel.DataAnnotations;
using System.Data;
using System.Data.Common;
using System.Security.Claims;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Storage;
using RavApi.Data;
using RavApi.Models;

namespace RavApi.Controllers;

[ApiController]
[Route("admin-api/users")]
[Authorize(Policy = "admin")]
public sealed class AdminUsersController : ControllerBase
{
    private const int MaximumAdjustment = 1_000_000;
    private readonly AppDbContext _db;

    public AdminUsersController(AppDbContext db) => _db = db;

    [HttpGet]
    public async Task<IActionResult> List(
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 25,
        CancellationToken cancellationToken = default)
    {
        long skip = ((long)page - 1) * pageSize;
        if (page < 1 || pageSize is < 1 or > 50 || skip > int.MaxValue || (search?.Length ?? 0) > 64)
        {
            return BadRequest(new { message = "Use page >= 1, pageSize 1–50 and a search up to 64 characters." });
        }

        string normalizedSearch = search?.Trim() ?? string.Empty;
        IQueryable<Player> players = _db.Players.AsNoTracking();
        if (normalizedSearch.Length > 0)
        {
            string pattern = $"%{normalizedSearch}%";
            players = int.TryParse(normalizedSearch, out int searchedId)
                ? players.Where(player => EF.Functions.ILike(player.Username, pattern) || player.Id == searchedId)
                : players.Where(player => EF.Functions.ILike(player.Username, pattern));
        }

        int total = await players.CountAsync(cancellationToken);
        var items = await players
            .OrderBy(player => player.Username)
            .ThenBy(player => player.Id)
            .Skip((int)skip)
            .Take(pageSize)
            .Select(player => new AdminUserListItem
            {
                Id = player.Id,
                Username = player.Username,
                CreatedAtUtc = player.CreatedAt,
                IsAdmin = player.IsAdmin,
                Mmr = player.Mmr,
                Bolts = player.Bolts,
                Adamant = player.Adamant,
                FreeXp = player.FreeXp,
                VehicleCount = _db.UserVehicles.Count(vehicle => vehicle.UserId == player.Id)
            })
            .ToListAsync(cancellationToken);

        return Ok(new { items, total, page, pageSize, pageCount = (int)Math.Ceiling(total / (double)pageSize) });
    }

    [HttpGet("{userId:int}")]
    public async Task<IActionResult> GetDetails(int userId, CancellationToken cancellationToken)
    {
        int currentAdminId = GetCurrentUserId();
        var player = await _db.Players.AsNoTracking()
            .Where(item => item.Id == userId)
            .Select(item => new AdminUserDetail
            {
                Id = item.Id,
                Username = item.Username,
                CreatedAtUtc = item.CreatedAt,
                IsAdmin = item.IsAdmin,
                Mmr = item.Mmr,
                Bolts = item.Bolts,
                Adamant = item.Adamant,
                FreeXp = item.FreeXp,
                Battles = _db.MatchParticipants.Count(match => match.UserId == item.Id && match.IsFinalized),
                IsCurrentAdmin = item.Id == currentAdminId,
                AdminCount = _db.Players.Count(candidate => candidate.IsAdmin)
            })
            .SingleOrDefaultAsync(cancellationToken);

        if (player == null)
        {
            return NotFound(new { message = "User not found." });
        }

        player.Vehicles = await _db.UserVehicles.AsNoTracking()
            .Where(owned => owned.UserId == userId)
            .OrderByDescending(owned => owned.IsActive)
            .ThenBy(owned => owned.Vehicle!.Level)
            .Select(owned => new AdminOwnedVehicle
            {
                VehicleId = owned.VehicleId,
                Code = owned.Vehicle!.Code,
                Name = owned.Vehicle.Name,
                Level = owned.Vehicle.Level,
                Xp = owned.Xp,
                IsActive = owned.IsActive,
                IsResearched = _db.UserVehicleResearches.Any(research =>
                    research.UserId == userId && research.VehicleId == owned.VehicleId)
            })
            .ToListAsync(cancellationToken);

        player.RecentAdjustments = await _db.AdminPlayerAdjustments.AsNoTracking()
            .Where(adjustment => adjustment.PlayerUserId == userId)
            .OrderByDescending(adjustment => adjustment.CreatedAtUtc)
            .Take(15)
            .Select(adjustment => new AdminAdjustmentHistoryItem
            {
                Id = adjustment.Id,
                AdminUsername = adjustment.AdminUsername,
                Resource = adjustment.Resource,
                AmountDelta = adjustment.AmountDelta,
                BalanceBefore = adjustment.BalanceBefore,
                BalanceAfter = adjustment.BalanceAfter,
                VehicleName = adjustment.VehicleNameSnapshot,
                Reason = adjustment.Reason,
                CreatedAtUtc = adjustment.CreatedAtUtc
            })
            .ToListAsync(cancellationToken);

        player.RecentActions = await _db.AdminUserActionAudits.AsNoTracking()
            .Where(action => action.TargetUserId == userId)
            .OrderByDescending(action => action.CreatedAtUtc)
            .Take(15)
            .Select(action => new AdminUserActionHistoryItem
            {
                Id = action.Id,
                AdminUsername = action.AdminUsername,
                TargetUsername = action.TargetUsername,
                Action = action.Action,
                VehicleName = action.VehicleName,
                Reason = action.Reason,
                CreatedAtUtc = action.CreatedAtUtc
            })
            .ToListAsync(cancellationToken);

        return Ok(player);
    }

    [HttpGet("vehicles")]
    public async Task<IActionResult> ListGrantableVehicles(CancellationToken cancellationToken)
    {
        var vehicles = await _db.Vehicles.AsNoTracking()
            .Where(vehicle => vehicle.IsVisible)
            .OrderBy(vehicle => vehicle.Faction!.Name)
            .ThenBy(vehicle => vehicle.Level)
            .ThenBy(vehicle => vehicle.Name)
            .Select(vehicle => new AdminVehicleCatalogItem
            {
                Id = vehicle.Id,
                Code = vehicle.Code,
                Name = vehicle.Name,
                Level = vehicle.Level,
                FactionName = vehicle.Faction!.Name,
                Branch = vehicle.Branch,
                Class = vehicle.Class.ToString()
            })
            .ToListAsync(cancellationToken);

        return Ok(new { items = vehicles });
    }

    [HttpGet("actions")]
    public async Task<IActionResult> ListRecentActions([FromQuery] int take = 50, CancellationToken cancellationToken = default)
    {
        if (take is < 1 or > 100)
        {
            return BadRequest(new { message = "Choose between 1 and 100 recent actions." });
        }

        var items = await _db.AdminUserActionAudits.AsNoTracking()
            .OrderByDescending(action => action.CreatedAtUtc)
            .Take(take)
            .Select(action => new AdminUserActionHistoryItem
            {
                Id = action.Id,
                AdminUsername = action.AdminUsername,
                TargetUsername = action.TargetUsername,
                Action = action.Action,
                VehicleName = action.VehicleName,
                Reason = action.Reason,
                CreatedAtUtc = action.CreatedAtUtc
            })
            .ToListAsync(cancellationToken);

        return Ok(new { items });
    }

    [HttpPost("{userId:int}/role")]
    public async Task<IActionResult> SetAdminRole(
        int userId,
        [FromBody] AdminRoleRequest request,
        CancellationToken cancellationToken)
    {
        if (!IsValidReason(request.Reason))
        {
            return BadRequest(new { message = "Add a reason between 3 and 240 characters." });
        }

        var actor = await GetAdminActorAsync(cancellationToken);
        if (actor == null)
        {
            return Forbid();
        }

        return await ExecuteAdminTransactionAsync(async transaction =>
        {
            await AcquireAdminMutationLockAsync(transaction, cancellationToken);

            var target = await _db.Players.SingleOrDefaultAsync(player => player.Id == userId, cancellationToken);
            if (target == null)
            {
                return NotFound(new { message = "User not found." });
            }

            if (target.IsAdmin == request.IsAdmin)
            {
                return Conflict(new { message = request.IsAdmin ? "This user is already an administrator." : "This user is not an administrator." });
            }

            if (!request.IsAdmin)
            {
                if (actor.Value.UserId == userId)
                {
                    return Conflict(new { message = "You cannot revoke your own administrator access." });
                }

                int adminCount = await _db.Players.CountAsync(player => player.IsAdmin, cancellationToken);
                if (adminCount <= 1)
                {
                    return Conflict(new { message = "The last administrator cannot be removed." });
                }
            }

            bool wasAdmin = target.IsAdmin;
            target.IsAdmin = request.IsAdmin;
            AddActionAudit(actor.Value, target.Id, target.Username,
                request.IsAdmin ? "admin_granted" : "admin_revoked", null, null, null, request.Reason);
            await _db.SaveChangesAsync(cancellationToken);

            return Ok(new { ok = true, userId = target.Id, target.Username, target.IsAdmin, previousIsAdmin = wasAdmin });
        }, cancellationToken);
    }

    [HttpPost("{userId:int}/vehicles")]
    public async Task<IActionResult> GrantVehicle(
        int userId,
        [FromBody] AdminVehicleGrantRequest request,
        CancellationToken cancellationToken)
    {
        if (!IsValidReason(request.Reason))
        {
            return BadRequest(new { message = "Add a reason between 3 and 240 characters." });
        }

        var actor = await GetAdminActorAsync(cancellationToken);
        if (actor == null)
        {
            return Forbid();
        }

        var vehicle = await _db.Vehicles.AsNoTracking()
            .Where(item => item.Id == request.VehicleId && item.IsVisible)
            .Select(item => new { item.Id, item.Code, item.Name })
            .SingleOrDefaultAsync(cancellationToken);
        if (vehicle == null)
        {
            return NotFound(new { message = "Visible vehicle not found." });
        }

        return await ExecuteAdminTransactionAsync(async _ =>
        {
            var target = await _db.Players.AsNoTracking()
                .Where(player => player.Id == userId)
                .Select(player => new { player.Id, player.Username })
                .SingleOrDefaultAsync(cancellationToken);
            if (target == null)
            {
                return NotFound(new { message = "User not found." });
            }

            if (await _db.UserVehicles.AnyAsync(owned => owned.UserId == userId && owned.VehicleId == vehicle.Id, cancellationToken))
            {
                return Conflict(new { message = "This user already owns that vehicle." });
            }

            bool becomesActive = !await _db.UserVehicles.AnyAsync(owned => owned.UserId == userId, cancellationToken);
            _db.UserVehicles.Add(new UserVehicle
            {
                UserId = userId,
                VehicleId = vehicle.Id,
                IsActive = becomesActive,
                Xp = 0
            });
            if (!await _db.UserVehicleResearches.AnyAsync(research => research.UserId == userId && research.VehicleId == vehicle.Id, cancellationToken))
            {
                _db.UserVehicleResearches.Add(new UserVehicleResearch
                {
                    UserId = userId,
                    VehicleId = vehicle.Id,
                    ResearchedAt = DateTimeOffset.UtcNow
                });
            }

            AddActionAudit(actor.Value, target.Id, target.Username, "vehicle_granted",
                vehicle.Id, vehicle.Code, vehicle.Name, request.Reason);
            await _db.SaveChangesAsync(cancellationToken);

            return Ok(new { ok = true, userId, vehicleId = vehicle.Id, vehicle.Code, vehicle.Name, isActive = becomesActive });
        }, cancellationToken);
    }

    [HttpDelete("{userId:int}/vehicles/{vehicleId:int}")]
    public async Task<IActionResult> RemoveVehicle(
        int userId,
        int vehicleId,
        [FromBody] AdminReasonRequest request,
        CancellationToken cancellationToken)
    {
        if (!IsValidReason(request.Reason))
        {
            return BadRequest(new { message = "Add a reason between 3 and 240 characters." });
        }

        var actor = await GetAdminActorAsync(cancellationToken);
        if (actor == null)
        {
            return Forbid();
        }

        return await ExecuteAdminTransactionAsync(async _ =>
        {
            var target = await _db.Players.AsNoTracking()
                .Where(player => player.Id == userId)
                .Select(player => new { player.Id, player.Username })
                .SingleOrDefaultAsync(cancellationToken);
            if (target == null)
            {
                return NotFound(new { message = "User not found." });
            }

            var ownedVehicles = await _db.UserVehicles
                .Where(owned => owned.UserId == userId)
                .Include(owned => owned.Vehicle)
                .ToListAsync(cancellationToken);
            if (ownedVehicles.Count <= 1)
            {
                return Conflict(new { message = "The player's last vehicle cannot be removed." });
            }

            var owned = ownedVehicles.SingleOrDefault(item => item.VehicleId == vehicleId);
            if (owned?.Vehicle == null)
            {
                return NotFound(new { message = "The player does not own that vehicle." });
            }

            bool wasActive = owned.IsActive;
            if (wasActive)
            {
                owned.IsActive = false;
                await _db.SaveChangesAsync(cancellationToken);
            }

            _db.UserVehicles.Remove(owned);
            if (wasActive)
            {
                var replacement = ownedVehicles
                    .Where(item => item.VehicleId != vehicleId)
                    .OrderByDescending(item => item.Xp)
                    .First();
                replacement.IsActive = true;
            }

            AddActionAudit(actor.Value, target.Id, target.Username, "vehicle_removed",
                owned.VehicleId, owned.Vehicle.Code, owned.Vehicle.Name, request.Reason);
            await _db.SaveChangesAsync(cancellationToken);

            return Ok(new { ok = true, userId, vehicleId, wasActive, researchPreserved = true });
        }, cancellationToken);
    }

    [HttpDelete("{userId:int}")]
    public async Task<IActionResult> DeleteAccount(
        int userId,
        [FromBody] AdminUserDeleteRequest request,
        CancellationToken cancellationToken)
    {
        if (!IsValidReason(request.Reason))
        {
            return BadRequest(new { message = "Add a reason between 3 and 240 characters." });
        }

        var actor = await GetAdminActorAsync(cancellationToken);
        if (actor == null)
        {
            return Forbid();
        }

        if (actor.Value.UserId == userId)
        {
            return Conflict(new { message = "You cannot delete your own administrator account." });
        }

        return await ExecuteAdminTransactionAsync(async transaction =>
        {
            await AcquireAdminMutationLockAsync(transaction, cancellationToken);

            var target = await _db.Players.SingleOrDefaultAsync(player => player.Id == userId, cancellationToken);
            if (target == null)
            {
                return NotFound(new { message = "User not found." });
            }

            if (!string.Equals(request.ConfirmationUsername?.Trim(), target.Username, StringComparison.OrdinalIgnoreCase))
            {
                return BadRequest(new { message = "Type the user's exact account name to confirm deletion." });
            }

            if (target.IsAdmin && await _db.Players.CountAsync(player => player.IsAdmin, cancellationToken) <= 1)
            {
                return Conflict(new { message = "The last administrator account cannot be deleted." });
            }

            bool hasActiveMatch = await _db.MatchParticipants.AnyAsync(participant =>
                participant.UserId == userId && participant.Match != null && participant.Match.EndedAt == null,
                cancellationToken);
            if (hasActiveMatch)
            {
                return Conflict(new { message = "The account cannot be deleted while the player is in an active match." });
            }

            _db.AdminUserActionAudits.Add(new AdminUserActionAudit
            {
                AdminUserId = actor.Value.UserId,
                AdminUsername = actor.Value.Username,
                TargetUserId = target.Id,
                TargetUsername = target.Username,
                Action = "account_deleted",
                Reason = request.Reason.Trim(),
                CreatedAtUtc = DateTimeOffset.UtcNow
            });

            await _db.ConnectionTickets.Where(ticket => ticket.UserId == userId).ExecuteDeleteAsync(cancellationToken);
            await _db.UserSessions.Where(session => session.UserId == userId).ExecuteDeleteAsync(cancellationToken);
            _db.Players.Remove(target);
            await _db.SaveChangesAsync(cancellationToken);

            return Ok(new
            {
                ok = true,
                deletedUserId = userId,
                deletedUsername = target.Username,
                matchParticipantHistoryDeleted = true
            });
        }, cancellationToken);
    }

    [HttpPost("{userId:int}/adjustments")]
    public async Task<IActionResult> Adjust(
        int userId,
        [FromBody] AdminAdjustmentRequest request,
        CancellationToken cancellationToken)
    {
        string resource = request.Resource.Trim().ToLowerInvariant();
        if (request.AmountDelta == 0 || request.AmountDelta < -MaximumAdjustment || request.AmountDelta > MaximumAdjustment)
        {
            return BadRequest(new { message = "Adjustment must be between -1,000,000 and 1,000,000, and cannot be zero." });
        }

        if (string.IsNullOrWhiteSpace(request.Reason) || request.Reason.Trim().Length < 3)
        {
            return BadRequest(new { message = "Add a short reason for the adjustment." });
        }

        string table;
        string column;
        string? vehicleName = null;
        int? vehicleId = null;
        switch (resource)
        {
            case "bolts":
                table = "Players";
                column = "Bolts";
                break;
            case "adamant":
                table = "Players";
                column = "Adamant";
                break;
            case "freexp":
                resource = "freeXp";
                table = "Players";
                column = "FreeXp";
                break;
            case "mmr":
                table = "Players";
                column = "Mmr";
                break;
            case "vehiclexp":
                resource = "vehicleXp";
                if (request.VehicleId is not int requestedVehicleId || requestedVehicleId <= 0)
                {
                    return BadRequest(new { message = "Select one of the player's owned machines for vehicle XP." });
                }

                var ownedVehicle = await _db.UserVehicles.AsNoTracking()
                    .Where(owned => owned.UserId == userId && owned.VehicleId == requestedVehicleId)
                    .Select(owned => new { owned.VehicleId, VehicleName = owned.Vehicle!.Name })
                    .SingleOrDefaultAsync(cancellationToken);
                if (ownedVehicle == null)
                {
                    return BadRequest(new { message = "That machine is not in this player's account." });
                }

                vehicleId = ownedVehicle.VehicleId;
                vehicleName = ownedVehicle.VehicleName;
                table = "UserVehicles";
                column = "Xp";
                break;
            default:
                return BadRequest(new { message = "Choose Bolts, Adamant, Free XP, MMR, or owned machine XP." });
        }

        int adminUserId = int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out int parsedAdminId)
            ? parsedAdminId
            : 0;
        if (adminUserId <= 0)
        {
            return Forbid();
        }

        string? adminUsername = await _db.Players.AsNoTracking()
            .Where(player => player.Id == adminUserId)
            .Select(player => player.Username)
            .SingleOrDefaultAsync(cancellationToken);
        if (adminUsername == null)
        {
            return Forbid();
        }

        if (!await _db.Players.AsNoTracking().AnyAsync(player => player.Id == userId, cancellationToken))
        {
            return NotFound(new { message = "User not found." });
        }

        DateTime utcNow = DateTime.UtcNow;
        var operationCreatedAtUtc = new DateTimeOffset(utcNow.Ticks - utcNow.Ticks % 10, TimeSpan.Zero);

        return await ExecuteAdminTransactionAsync(async transaction =>
        {
            var previousAttempt = await _db.AdminPlayerAdjustments.AsNoTracking()
                .SingleOrDefaultAsync(adjustment =>
                    adjustment.AdminUserId == adminUserId
                    && adjustment.PlayerUserId == userId
                    && adjustment.Resource == resource
                    && adjustment.AmountDelta == request.AmountDelta
                    && adjustment.Reason == request.Reason.Trim()
                    && adjustment.CreatedAtUtc == operationCreatedAtUtc,
                    cancellationToken);
            if (previousAttempt != null)
            {
                return Ok(new
                {
                    ok = true,
                    adjustment = new
                    {
                        previousAttempt.Id,
                        previousAttempt.Resource,
                        previousAttempt.AmountDelta,
                        previousAttempt.BalanceBefore,
                        previousAttempt.BalanceAfter,
                        previousAttempt.VehicleId,
                        previousAttempt.VehicleNameSnapshot,
                        previousAttempt.Reason,
                        previousAttempt.CreatedAtUtc
                    }
                });
            }

            int? balanceAfter = await ExecuteAtomicAdjustmentAsync(
                table,
                column,
                userId,
                vehicleId,
                request.AmountDelta,
                transaction.GetDbTransaction(),
                cancellationToken);

            if (balanceAfter == null)
            {
                return BadRequest(new { message = "The adjustment would make this value negative or exceed the supported limit." });
            }

            int balanceBefore = checked(balanceAfter.Value - request.AmountDelta);
            var auditEntry = new AdminPlayerAdjustment
            {
                AdminUserId = adminUserId,
                AdminUsername = adminUsername,
                PlayerUserId = userId,
                Resource = resource,
                AmountDelta = request.AmountDelta,
                BalanceBefore = balanceBefore,
                BalanceAfter = balanceAfter.Value,
                VehicleId = vehicleId,
                VehicleNameSnapshot = vehicleName,
                Reason = request.Reason.Trim(),
                CreatedAtUtc = operationCreatedAtUtc
            };
            _db.AdminPlayerAdjustments.Add(auditEntry);
            await _db.SaveChangesAsync(cancellationToken);

            return Ok(new
            {
                ok = true,
                adjustment = new
                {
                    auditEntry.Id,
                    auditEntry.Resource,
                    auditEntry.AmountDelta,
                    auditEntry.BalanceBefore,
                    auditEntry.BalanceAfter,
                    auditEntry.VehicleId,
                    auditEntry.VehicleNameSnapshot,
                    auditEntry.Reason,
                    auditEntry.CreatedAtUtc
                }
            });
        }, cancellationToken);
    }

    private async Task<int?> ExecuteAtomicAdjustmentAsync(
        string table,
        string column,
        int userId,
        int? vehicleId,
        int amountDelta,
        DbTransaction transaction,
        CancellationToken cancellationToken)
    {
        DbConnection connection = _db.Database.GetDbConnection();
        await using DbCommand command = connection.CreateCommand();
        command.Transaction = transaction;

        string targetPredicate = vehicleId.HasValue
            ? "\"UserId\" = @userId AND \"VehicleId\" = @vehicleId"
            : "\"Id\" = @userId";
        command.CommandText = $"UPDATE \"{table}\" SET \"{column}\" = \"{column}\" + @amountDelta " +
            $"WHERE {targetPredicate} AND \"{column}\"::bigint + @amountDelta BETWEEN 0 AND 2147483647 " +
            $"RETURNING \"{column}\";";
        AddParameter(command, "amountDelta", amountDelta);
        AddParameter(command, "userId", userId);
        if (vehicleId.HasValue)
        {
            AddParameter(command, "vehicleId", vehicleId.Value);
        }

        object? result = await command.ExecuteScalarAsync(cancellationToken);
        return result == null || result == DBNull.Value ? null : Convert.ToInt32(result);
    }

    private async Task<IActionResult> ExecuteAdminTransactionAsync(
        Func<IDbContextTransaction, Task<IActionResult>> operation,
        CancellationToken cancellationToken)
    {
        var strategy = _db.Database.CreateExecutionStrategy();
        return await strategy.ExecuteAsync(async () =>
        {
            _db.ChangeTracker.Clear();
            await using var transaction = await _db.Database.BeginTransactionAsync(
                IsolationLevel.ReadCommitted,
                cancellationToken);
            IActionResult result = await operation(transaction);
            if (result is OkObjectResult or OkResult)
            {
                await transaction.CommitAsync(cancellationToken);
            }

            return result;
        });
    }

    private static void AddParameter(DbCommand command, string name, int value)
    {
        DbParameter parameter = command.CreateParameter();
        parameter.ParameterName = name;
        parameter.Value = value;
        command.Parameters.Add(parameter);
    }

    private int GetCurrentUserId()
    {
        return int.TryParse(User.FindFirstValue(ClaimTypes.NameIdentifier), out int userId)
            ? userId
            : 0;
    }

    private async Task<(int UserId, string Username)?> GetAdminActorAsync(CancellationToken cancellationToken)
    {
        int userId = GetCurrentUserId();
        if (userId <= 0)
        {
            return null;
        }

        string? username = await _db.Players.AsNoTracking()
            .Where(player => player.Id == userId && player.IsAdmin)
            .Select(player => player.Username)
            .SingleOrDefaultAsync(cancellationToken);
        return username == null ? null : (userId, username);
    }

    private void AddActionAudit(
        (int UserId, string Username) actor,
        int targetUserId,
        string targetUsername,
        string action,
        int? vehicleId,
        string? vehicleCode,
        string? vehicleName,
        string reason)
    {
        _db.AdminUserActionAudits.Add(new AdminUserActionAudit
        {
            AdminUserId = actor.UserId,
            AdminUsername = actor.Username,
            TargetUserId = targetUserId,
            TargetUsername = targetUsername,
            Action = action,
            VehicleId = vehicleId,
            VehicleCode = vehicleCode,
            VehicleName = vehicleName,
            Reason = reason.Trim(),
            CreatedAtUtc = DateTimeOffset.UtcNow
        });
    }

    private async Task AcquireAdminMutationLockAsync(
        IDbContextTransaction transaction,
        CancellationToken cancellationToken)
    {
        DbConnection connection = _db.Database.GetDbConnection();
        await using DbCommand command = connection.CreateCommand();
        command.Transaction = transaction.GetDbTransaction();
        command.CommandText = "SELECT pg_advisory_xact_lock(734732813672146);";
        await command.ExecuteScalarAsync(cancellationToken);
    }

    private static bool IsValidReason(string? reason)
    {
        return reason != null && reason.Trim().Length is >= 3 and <= 240;
    }
}

public sealed class AdminAdjustmentRequest
{
    [Required]
    [StringLength(32)]
    public string Resource { get; set; } = string.Empty;

    [Range(-1_000_000, 1_000_000)]
    public int AmountDelta { get; set; }

    public int? VehicleId { get; set; }

    [Required]
    [StringLength(240, MinimumLength = 3)]
    public string Reason { get; set; } = string.Empty;
}

public class AdminUserListItem
{
    public int Id { get; set; }
    public string Username { get; set; } = string.Empty;
    public DateTimeOffset CreatedAtUtc { get; set; }
    public bool IsAdmin { get; set; }
    public int Mmr { get; set; }
    public int Bolts { get; set; }
    public int Adamant { get; set; }
    public int FreeXp { get; set; }
    public int VehicleCount { get; set; }
}

public sealed class AdminUserDetail : AdminUserListItem
{
    public int Battles { get; set; }
    public bool IsCurrentAdmin { get; set; }
    public int AdminCount { get; set; }
    public List<AdminOwnedVehicle> Vehicles { get; set; } = new();
    public List<AdminAdjustmentHistoryItem> RecentAdjustments { get; set; } = new();
    public List<AdminUserActionHistoryItem> RecentActions { get; set; } = new();
}

public sealed class AdminVehicleCatalogItem
{
    public int Id { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public int Level { get; set; }
    public string FactionName { get; set; } = string.Empty;
    public string Branch { get; set; } = string.Empty;
    public string Class { get; set; } = string.Empty;
}

public sealed class AdminOwnedVehicle
{
    public int VehicleId { get; set; }
    public string Code { get; set; } = string.Empty;
    public string Name { get; set; } = string.Empty;
    public int Level { get; set; }
    public int Xp { get; set; }
    public bool IsActive { get; set; }
    public bool IsResearched { get; set; }
}

public sealed class AdminAdjustmentHistoryItem
{
    public long Id { get; set; }
    public string AdminUsername { get; set; } = string.Empty;
    public string Resource { get; set; } = string.Empty;
    public int AmountDelta { get; set; }
    public int BalanceBefore { get; set; }
    public int BalanceAfter { get; set; }
    public string? VehicleName { get; set; }
    public string Reason { get; set; } = string.Empty;
    public DateTimeOffset CreatedAtUtc { get; set; }
}

public sealed class AdminUserActionHistoryItem
{
    public long Id { get; set; }
    public string AdminUsername { get; set; } = string.Empty;
    public string TargetUsername { get; set; } = string.Empty;
    public string Action { get; set; } = string.Empty;
    public string? VehicleName { get; set; }
    public string Reason { get; set; } = string.Empty;
    public DateTimeOffset CreatedAtUtc { get; set; }
}

public sealed class AdminRoleRequest
{
    public bool IsAdmin { get; set; }

    [Required]
    [StringLength(240, MinimumLength = 3)]
    public string Reason { get; set; } = string.Empty;
}

public class AdminReasonRequest
{
    [Required]
    [StringLength(240, MinimumLength = 3)]
    public string Reason { get; set; } = string.Empty;
}

public sealed class AdminVehicleGrantRequest : AdminReasonRequest
{
    [Range(1, int.MaxValue)]
    public int VehicleId { get; set; }
}

public sealed class AdminUserDeleteRequest : AdminReasonRequest
{
    [Required]
    [StringLength(32)]
    public string ConfirmationUsername { get; set; } = string.Empty;
}
