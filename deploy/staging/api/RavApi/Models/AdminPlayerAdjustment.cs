using System;

namespace RavApi.Models;

public sealed class AdminPlayerAdjustment
{
    public long Id { get; set; }
    public int AdminUserId { get; set; }
    public string AdminUsername { get; set; } = string.Empty;
    public int PlayerUserId { get; set; }
    public string Resource { get; set; } = string.Empty;
    public int AmountDelta { get; set; }
    public int BalanceBefore { get; set; }
    public int BalanceAfter { get; set; }
    public int? VehicleId { get; set; }
    public string? VehicleNameSnapshot { get; set; }
    public string Reason { get; set; } = string.Empty;
    public DateTimeOffset CreatedAtUtc { get; set; }
}
