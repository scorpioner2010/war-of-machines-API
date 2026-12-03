namespace RavApi.Models;

/// <summary>
/// Immutable snapshot of a privileged account or vehicle operation.
/// Player identities are snapshots rather than foreign keys so deletion remains auditable.
/// </summary>
public sealed class AdminUserActionAudit
{
    public long Id { get; set; }
    public int AdminUserId { get; set; }
    public string AdminUsername { get; set; } = string.Empty;
    public int TargetUserId { get; set; }
    public string TargetUsername { get; set; } = string.Empty;
    public string Action { get; set; } = string.Empty;
    public int? VehicleId { get; set; }
    public string? VehicleCode { get; set; }
    public string? VehicleName { get; set; }
    public string Reason { get; set; } = string.Empty;
    public DateTimeOffset CreatedAtUtc { get; set; }
}
