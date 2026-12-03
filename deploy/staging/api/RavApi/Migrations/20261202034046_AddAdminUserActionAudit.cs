using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace RavApi.Migrations
{
    /// <inheritdoc />
    public partial class AddAdminUserActionAudit : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "AdminUserActionAudits",
                columns: table => new
                {
                    Id = table.Column<long>(type: "bigint", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    AdminUserId = table.Column<int>(type: "integer", nullable: false),
                    AdminUsername = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    TargetUserId = table.Column<int>(type: "integer", nullable: false),
                    TargetUsername = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    Action = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    VehicleId = table.Column<int>(type: "integer", nullable: true),
                    VehicleCode = table.Column<string>(type: "character varying(64)", maxLength: 64, nullable: true),
                    VehicleName = table.Column<string>(type: "character varying(80)", maxLength: 80, nullable: true),
                    Reason = table.Column<string>(type: "character varying(240)", maxLength: 240, nullable: false),
                    CreatedAtUtc = table.Column<DateTimeOffset>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_AdminUserActionAudits", x => x.Id);
                });

            migrationBuilder.CreateIndex(
                name: "IX_AdminUserActionAudits_CreatedAtUtc",
                table: "AdminUserActionAudits",
                column: "CreatedAtUtc");

            migrationBuilder.CreateIndex(
                name: "IX_AdminUserActionAudits_TargetUserId_CreatedAtUtc",
                table: "AdminUserActionAudits",
                columns: new[] { "TargetUserId", "CreatedAtUtc" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "AdminUserActionAudits");
        }
    }
}
