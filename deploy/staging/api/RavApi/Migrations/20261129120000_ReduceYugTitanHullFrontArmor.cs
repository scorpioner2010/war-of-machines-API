using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using RavApi.Data;

namespace RavApi.Migrations
{
    [DbContext(typeof(AppDbContext))]
    [Migration("20261129120000_ReduceYugTitanHullFrontArmor")]
    public sealed class ReduceYugTitanHullFrontArmor : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DO $$
                BEGIN
                    IF (SELECT COUNT(*) FROM "Vehicles" WHERE "Code" = 'ia_l2_colossus') <> 1
                       OR NOT EXISTS (
                            SELECT 1 FROM "Vehicles"
                            WHERE "Code" = 'ia_l2_colossus'
                              AND "Name" = 'YUG Titan'
                              AND "Level" = 2
                              AND "HullArmorFront" = 102
                              AND "HullArmorSide" = 66
                              AND "HullArmorRear" = 46
                       ) THEN
                        RAISE EXCEPTION 'YUG Titan armor differs from the reviewed 102/66/46 state; refusing update.';
                    END IF;
                END $$;

                UPDATE "Vehicles"
                SET "HullArmorFront" = 90
                WHERE "Code" = 'ia_l2_colossus'
                  AND "HullArmorFront" = 102
                  AND "HullArmorSide" = 66
                  AND "HullArmorRear" = 46;
                """);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DO $$
                BEGIN
                    IF (SELECT COUNT(*) FROM "Vehicles" WHERE "Code" = 'ia_l2_colossus') <> 1
                       OR NOT EXISTS (
                            SELECT 1 FROM "Vehicles"
                            WHERE "Code" = 'ia_l2_colossus'
                              AND "Name" = 'YUG Titan'
                              AND "Level" = 2
                              AND "HullArmorFront" = 90
                              AND "HullArmorSide" = 66
                              AND "HullArmorRear" = 46
                       ) THEN
                        RAISE EXCEPTION 'YUG Titan armor differs from the reviewed 90/66/46 state; refusing rollback.';
                    END IF;
                END $$;

                UPDATE "Vehicles"
                SET "HullArmorFront" = 102
                WHERE "Code" = 'ia_l2_colossus'
                  AND "HullArmorFront" = 90
                  AND "HullArmorSide" = 66
                  AND "HullArmorRear" = 46;
                """);
        }
    }
}
