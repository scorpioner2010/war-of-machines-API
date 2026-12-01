using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using RavApi.Data;
using RavApi.Models;

namespace RavApi.Controllers;

[ApiController]
[Route("site-data")]
public sealed class SiteDataController : ControllerBase
{
    private readonly AppDbContext _db;

    public SiteDataController(AppDbContext db)
    {
        _db = db;
    }

    [HttpGet("catalog")]
    public IActionResult GetCatalog()
    {
        List<Faction> factions = _db.Factions.AsNoTracking().OrderBy(x => x.Name).ToList();
        List<Vehicle> vehicles = _db.Vehicles
            .AsNoTracking()
            .Include(x => x.Faction)
            .Where(x => x.IsVisible)
            .OrderBy(x => x.Faction!.Name)
            .ThenBy(x => x.Level)
            .ThenBy(x => x.Name)
            .ToList();
        List<VehicleResearchRequirement> requirements = _db.VehicleResearchRequirements
            .AsNoTracking()
            .ToList();

        return Ok(new
        {
            factions = factions.Select(x => new
            {
                id = x.Id,
                code = x.Code,
                name = x.Name,
                description = x.Description ?? string.Empty
            }),
            vehicles = vehicles.Select(x => ToVehicleDto(x, requirements))
        });
    }

    [HttpGet("tree")]
    public IActionResult GetTree([FromQuery] string? faction = null)
    {
        IQueryable<Vehicle> query = _db.Vehicles
            .AsNoTracking()
            .Include(x => x.Faction);

        if (!string.IsNullOrWhiteSpace(faction))
        {
            string factionCode = faction.Trim();
            query = query.Where(x => x.Faction != null && x.Faction.Code == factionCode);
        }

        List<Vehicle> vehicles = query.OrderBy(x => x.Level).ThenBy(x => x.Id).ToList();
        HashSet<int> vehicleIds = vehicles.Select(x => x.Id).ToHashSet();
        List<VehicleResearchRequirement> edges = _db.VehicleResearchRequirements
            .AsNoTracking()
            .Where(x => vehicleIds.Contains(x.PredecessorVehicleId) && vehicleIds.Contains(x.SuccessorVehicleId))
            .ToList();

        return Ok(new
        {
            nodes = vehicles.Select(x => x.IsVisible
                ? ToVehicleDto(x, edges)
                : new SiteVehicleDto
                {
                    Id = x.Id,
                    Level = x.Level,
                    Branch = x.Branch,
                    FactionCode = x.Faction?.Code ?? string.Empty,
                    FactionName = x.Faction?.Name ?? string.Empty,
                    IsVisible = false
                }),
            edges = edges.Select(x => new
            {
                fromId = x.PredecessorVehicleId,
                toId = x.SuccessorVehicleId,
                requiredXp = x.RequiredXpOnPredecessor
            })
        });
    }

    private static SiteVehicleDto ToVehicleDto(Vehicle vehicle, IReadOnlyCollection<VehicleResearchRequirement> requirements)
    {
        List<VehicleResearchRequirement> incoming = requirements
            .Where(x => x.SuccessorVehicleId == vehicle.Id)
            .ToList();

        return new SiteVehicleDto
        {
            Id = vehicle.Id,
            Code = vehicle.Code,
            Name = vehicle.Name,
            FactionCode = vehicle.Faction?.Code ?? string.Empty,
            FactionName = vehicle.Faction?.Name ?? string.Empty,
            Branch = vehicle.Branch,
            Class = vehicle.Class.ToString(),
            Level = vehicle.Level,
            PurchaseCost = vehicle.PurchaseCost,
            IsVisible = vehicle.IsVisible,
            Description = VehicleDescriptions.GetValueOrDefault(vehicle.Code, string.Empty),
            Hp = vehicle.HP,
            ShellSpeed = vehicle.ShellSpeed,
            ShellsCount = vehicle.ShellsCount,
            DamageMin = vehicle.DamageMin,
            DamageMax = vehicle.DamageMax,
            Penetration = vehicle.Penetration,
            ViewRange = vehicle.ViewRange,
            ReloadTime = vehicle.ReloadTime,
            Accuracy = vehicle.Accuracy,
            AimTime = vehicle.AimTime,
            Speed = vehicle.Speed,
            Acceleration = vehicle.Acceleration,
            EnginePower = vehicle.EnginePower,
            TraverseAcceleration = vehicle.TraverseAcceleration,
            TraverseSpeed = vehicle.TraverseSpeed,
            TurretTraverseSpeed = vehicle.TurretTraverseSpeed,
            TurretArmor = $"{vehicle.TurretArmorFront}/{vehicle.TurretArmorSide}/{vehicle.TurretArmorRear}",
            HullArmor = $"{vehicle.HullArmorFront}/{vehicle.HullArmorSide}/{vehicle.HullArmorRear}",
            ResearchFrom = incoming.Select(x => new SiteResearchRequirementDto
            {
                PredecessorVehicleId = x.PredecessorVehicleId,
                RequiredXp = x.RequiredXpOnPredecessor
            }).ToList()
        };
    }

    private static readonly Dictionary<string, string> VehicleDescriptions = new(StringComparer.Ordinal)
    {
        ["ia_l1_starter"] = "A balanced tracked scout and the starting platform of the Iron Alliance.",
        ["ia_l2_scout"] = "The fastest and most precise tracked scout in the Iron Alliance line, with the faction's longest view range.",
        ["ia_l2_guardian"] = "A tracked defender built around strong frontal armor and high penetration.",
        ["ia_l2_colossus"] = "The Iron Alliance's heaviest and most durable machine, with its strongest single-shot damage and penetration.",
        ["nv_l1_starter"] = "A bipedal starter scout with greater view range, projectile speed, and turning agility than the TZ-18.",
        ["nv_l2_scout"] = "A highly accurate, mobile scout with excellent view range that favors rapid fire over single-shot damage.",
        ["nv_l2_guardian"] = "A bipedal defender with the strongest penetration in its class and quick aiming among the Guardian machines.",
        ["nv_l2_colossus"] = "A heavy bipedal Colossus with high single-shot damage, strong armor, and notably agile turning."
    };
}

public sealed class SiteVehicleDto
{
    public int Id { get; set; }
    public string? Code { get; set; }
    public string? Name { get; set; }
    public string FactionCode { get; set; } = string.Empty;
    public string FactionName { get; set; } = string.Empty;
    public string? Branch { get; set; }
    public string? Class { get; set; }
    public int Level { get; set; }
    public int PurchaseCost { get; set; }
    public bool IsVisible { get; set; }
    public string? Description { get; set; }
    public int? Hp { get; set; }
    public float? ShellSpeed { get; set; }
    public int? ShellsCount { get; set; }
    public float? DamageMin { get; set; }
    public float? DamageMax { get; set; }
    public int? Penetration { get; set; }
    public float? ViewRange { get; set; }
    public float? ReloadTime { get; set; }
    public float? Accuracy { get; set; }
    public float? AimTime { get; set; }
    public float? Speed { get; set; }
    public float? Acceleration { get; set; }
    public float? EnginePower { get; set; }
    public float? TraverseAcceleration { get; set; }
    public float? TraverseSpeed { get; set; }
    public float? TurretTraverseSpeed { get; set; }
    public string? TurretArmor { get; set; }
    public string? HullArmor { get; set; }
    public List<SiteResearchRequirementDto> ResearchFrom { get; set; } = [];
}

public sealed class SiteResearchRequirementDto
{
    public int PredecessorVehicleId { get; set; }
    public int RequiredXp { get; set; }
}
