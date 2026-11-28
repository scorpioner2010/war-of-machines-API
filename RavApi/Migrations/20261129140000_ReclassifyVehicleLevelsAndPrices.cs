using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using RavApi.Data;

namespace RavApi.Migrations
{
    [DbContext(typeof(AppDbContext))]
    [Migration("20261129140000_ReclassifyVehicleLevelsAndPrices")]
    public sealed class ReclassifyVehicleLevelsAndPrices : Migration
    {
        private const string VehicleRowsJson = """
        [
          {"Code":"ia_l2_scout","Name":"TZ-23 101F","OldLevel":2,"NewLevel":2,"IsVisible":true,"OldCost":45300,"NewCost":45300},
          {"Code":"ia_l2_guardian","Name":"TZ-42","OldLevel":2,"NewLevel":3,"IsVisible":true,"OldCost":53800,"NewCost":90800},
          {"Code":"ia_l2_colossus","Name":"YUG Titan","OldLevel":2,"NewLevel":4,"IsVisible":true,"OldCost":59700,"NewCost":184700},
          {"Code":"ia_l3_scout_wraith","Name":"R30-Halberd","OldLevel":3,"NewLevel":4,"IsVisible":false,"OldCost":98600,"NewCost":171300},
          {"Code":"ia_l3_guardian_warder","Name":"BR-174 Deadlock","OldLevel":3,"NewLevel":3,"IsVisible":false,"OldCost":100400,"NewCost":104500},
          {"Code":"ia_l3_guardian_rampart","Name":"BR-160","OldLevel":3,"NewLevel":2,"IsVisible":false,"OldCost":108700,"NewCost":59400},
          {"Code":"ia_l3_colossus_mastodon","Name":"R42-Glaive 7B","OldLevel":3,"NewLevel":3,"IsVisible":false,"OldCost":116800,"NewCost":119400},
          {"Code":"ia_l4_guardian_citadel","Name":"Blackline-09 Mk. II","OldLevel":4,"NewLevel":5,"IsVisible":false,"OldCost":198700,"NewCost":286700},
          {"Code":"ia_l4_colossus_dreadnought","Name":"V-88/R Northstar","OldLevel":4,"NewLevel":4,"IsVisible":false,"OldCost":219400,"NewCost":220300},
          {"Code":"nv_l2_scout","Name":"N-17","OldLevel":2,"NewLevel":2,"IsVisible":true,"OldCost":46700,"NewCost":47200},
          {"Code":"nv_l2_guardian","Name":"ARGUS-7B","OldLevel":2,"NewLevel":3,"IsVisible":true,"OldCost":51900,"NewCost":93600},
          {"Code":"nv_l2_colossus","Name":"Cormorant 8C","OldLevel":2,"NewLevel":4,"IsVisible":true,"OldCost":57600,"NewCost":162500},
          {"Code":"nv_l3_scout_rift","Name":"VX-44/2","OldLevel":3,"NewLevel":3,"IsVisible":false,"OldCost":90500,"NewCost":97800},
          {"Code":"nv_l3_scout_specter","Name":"ZR-22 Knifepoint","OldLevel":3,"NewLevel":5,"IsVisible":false,"OldCost":94700,"NewCost":252400},
          {"Code":"nv_l4_scout_horizon","Name":"77-V Seeker","OldLevel":4,"NewLevel":4,"IsVisible":false,"OldCost":161300,"NewCost":194600},
          {"Code":"nv_l3_guardian_prism","Name":"P-8 Null Compass","OldLevel":3,"NewLevel":2,"IsVisible":false,"OldCost":102300,"NewCost":57800},
          {"Code":"nv_l3_colossus_harrow","Name":"S-404 Firebreak","OldLevel":3,"NewLevel":3,"IsVisible":false,"OldCost":112500,"NewCost":114800},
          {"Code":"nv_l3_colossus_oblivion","Name":"A-93 Graveward","OldLevel":3,"NewLevel":2,"IsVisible":false,"OldCost":119600,"NewCost":59900},
          {"Code":"nv_l4_colossus_eclipse","Name":"M-03 Sundown","OldLevel":4,"NewLevel":4,"IsVisible":false,"OldCost":229600,"NewCost":229800}
        ]
        """;

        private const string ResearchRowsJson = """
        [
          {"PredecessorCode":"ia_l1_starter","SuccessorCode":"ia_l2_scout","OldXp":920,"NewXp":920},
          {"PredecessorCode":"ia_l2_scout","SuccessorCode":"ia_l2_guardian","OldXp":1230,"NewXp":2320},
          {"PredecessorCode":"ia_l2_guardian","SuccessorCode":"ia_l2_colossus","OldXp":1470,"NewXp":6760},
          {"PredecessorCode":"ia_l1_starter","SuccessorCode":"ia_l3_guardian_rampart","OldXp":2760,"NewXp":1420},
          {"PredecessorCode":"ia_l3_guardian_rampart","SuccessorCode":"ia_l3_guardian_warder","OldXp":2380,"NewXp":2550},
          {"PredecessorCode":"ia_l3_guardian_warder","SuccessorCode":"ia_l3_scout_wraith","OldXp":2470,"NewXp":6450},
          {"PredecessorCode":"ia_l3_guardian_rampart","SuccessorCode":"ia_l3_colossus_mastodon","OldXp":2720,"NewXp":2780},
          {"PredecessorCode":"ia_l3_colossus_mastodon","SuccessorCode":"ia_l4_colossus_dreadnought","OldXp":7640,"NewXp":7580},
          {"PredecessorCode":"ia_l4_colossus_dreadnought","SuccessorCode":"ia_l4_guardian_citadel","OldXp":7120,"NewXp":10850},
          {"PredecessorCode":"nv_l1_starter","SuccessorCode":"nv_l2_scout","OldXp":970,"NewXp":1040},
          {"PredecessorCode":"nv_l2_scout","SuccessorCode":"nv_l2_guardian","OldXp":1180,"NewXp":2360},
          {"PredecessorCode":"nv_l2_guardian","SuccessorCode":"nv_l2_colossus","OldXp":1420,"NewXp":6250},
          {"PredecessorCode":"nv_l2_colossus","SuccessorCode":"nv_l3_scout_specter","OldXp":2350,"NewXp":9650},
          {"PredecessorCode":"nv_l1_starter","SuccessorCode":"nv_l3_guardian_prism","OldXp":2560,"NewXp":1360},
          {"PredecessorCode":"nv_l3_guardian_prism","SuccessorCode":"nv_l3_scout_rift","OldXp":2310,"NewXp":2440},
          {"PredecessorCode":"nv_l3_scout_rift","SuccessorCode":"nv_l4_colossus_eclipse","OldXp":7920,"NewXp":7920},
          {"PredecessorCode":"nv_l3_scout_rift","SuccessorCode":"nv_l4_scout_horizon","OldXp":6240,"NewXp":7100},
          {"PredecessorCode":"nv_l1_starter","SuccessorCode":"nv_l3_colossus_oblivion","OldXp":2790,"NewXp":1480},
          {"PredecessorCode":"nv_l3_colossus_oblivion","SuccessorCode":"nv_l3_colossus_harrow","OldXp":2630,"NewXp":2690}
        ]
        """;

        protected override void Up(MigrationBuilder migrationBuilder)
        {
            ApplyVerticalLevelsAndPrices(migrationBuilder, reverse: false);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            ApplyVerticalLevelsAndPrices(migrationBuilder, reverse: true);
        }

        private static void ApplyVerticalLevelsAndPrices(MigrationBuilder migrationBuilder, bool reverse)
        {
            var expectedLevelColumn = reverse ? "\"NewLevel\"" : "\"OldLevel\"";
            var targetLevelColumn = reverse ? "\"OldLevel\"" : "\"NewLevel\"";
            var expectedCostColumn = reverse ? "\"NewCost\"" : "\"OldCost\"";
            var targetCostColumn = reverse ? "\"OldCost\"" : "\"NewCost\"";
            var expectedXpColumn = reverse ? "\"NewXp\"" : "\"OldXp\"";
            var targetXpColumn = reverse ? "\"OldXp\"" : "\"NewXp\"";
            var escapedVehicleRows = VehicleRowsJson.Replace("'", "''", StringComparison.Ordinal);
            var escapedResearchRows = ResearchRowsJson.Replace("'", "''", StringComparison.Ordinal);

            var sql = $"""
                CREATE TEMP TABLE "_RavVerticalVehicleChanges" ON COMMIT DROP AS
                SELECT *
                FROM jsonb_to_recordset('{escapedVehicleRows}'::jsonb)
                    AS entry("Code" text, "Name" text, "OldLevel" integer, "NewLevel" integer, "IsVisible" boolean, "OldCost" integer, "NewCost" integer);

                CREATE TEMP TABLE "_RavVerticalResearchChanges" ON COMMIT DROP AS
                SELECT *
                FROM jsonb_to_recordset('{escapedResearchRows}'::jsonb)
                    AS entry("PredecessorCode" text, "SuccessorCode" text, "OldXp" integer, "NewXp" integer);

                DO $$
                BEGIN
                    IF (SELECT COUNT(*) FROM "Vehicles") <> 21
                       OR (SELECT COUNT(*) FROM "_RavVerticalVehicleChanges") <> 19
                       OR (SELECT COUNT(*) FROM "Vehicles" v JOIN "_RavVerticalVehicleChanges" x ON x."Code" = v."Code") <> 19 THEN
                        RAISE EXCEPTION 'Vehicle catalog differs from the reviewed 21-record/19-vehicle set; refusing update.';
                    END IF;
                    IF EXISTS (
                        SELECT 1
                        FROM "_RavVerticalVehicleChanges" x
                        JOIN "Vehicles" v ON v."Code" = x."Code"
                        WHERE v."Name" <> x."Name"
                           OR v."Level" <> x.{expectedLevelColumn}
                           OR v."PurchaseCost" <> x.{expectedCostColumn}
                           OR v."IsVisible" IS DISTINCT FROM x."IsVisible"
                    ) THEN
                        RAISE EXCEPTION 'Vehicle name, level, price, or visibility differs from the reviewed state; refusing update.';
                    END IF;
                    IF (SELECT COUNT(*) FROM "Vehicles" WHERE "Code" IN ('ia_l1_starter', 'nv_l1_starter') AND "Level" = 1 AND "PurchaseCost" = 0) <> 2 THEN
                        RAISE EXCEPTION 'Starter vehicle state differs from the reviewed L1/free baseline; refusing update.';
                    END IF;
                    IF (SELECT COUNT(*) FROM "VehicleResearchRequirements") <> 19
                       OR (SELECT COUNT(*) FROM "_RavVerticalResearchChanges") <> 19 THEN
                        RAISE EXCEPTION 'Research tree differs from the reviewed 19-edge set; refusing update.';
                    END IF;
                    IF (SELECT COUNT(*)
                        FROM "VehicleResearchRequirements" r
                        JOIN "Vehicles" p ON p."Id" = r."PredecessorVehicleId"
                        JOIN "Vehicles" s ON s."Id" = r."SuccessorVehicleId"
                        JOIN "_RavVerticalResearchChanges" x ON x."PredecessorCode" = p."Code" AND x."SuccessorCode" = s."Code") <> 19 THEN
                        RAISE EXCEPTION 'Research links differ from the reviewed 19-edge set; refusing update.';
                    END IF;
                    IF EXISTS (
                        SELECT 1
                        FROM "VehicleResearchRequirements" r
                        JOIN "Vehicles" p ON p."Id" = r."PredecessorVehicleId"
                        JOIN "Vehicles" s ON s."Id" = r."SuccessorVehicleId"
                        JOIN "_RavVerticalResearchChanges" x ON x."PredecessorCode" = p."Code" AND x."SuccessorCode" = s."Code"
                        WHERE r."RequiredXpOnPredecessor" <> x.{expectedXpColumn}
                    ) THEN
                        RAISE EXCEPTION 'Research XP differs from the reviewed state; refusing update.';
                    END IF;
                END $$;

                UPDATE "Vehicles" v
                SET "Level" = x.{targetLevelColumn},
                    "PurchaseCost" = x.{targetCostColumn}
                FROM "_RavVerticalVehicleChanges" x
                WHERE v."Code" = x."Code";

                UPDATE "VehicleResearchRequirements" r
                SET "RequiredXpOnPredecessor" = x.{targetXpColumn}
                FROM "_RavVerticalResearchChanges" x
                JOIN "Vehicles" p ON p."Code" = x."PredecessorCode"
                JOIN "Vehicles" s ON s."Code" = x."SuccessorCode"
                WHERE r."PredecessorVehicleId" = p."Id"
                  AND r."SuccessorVehicleId" = s."Id";
                """;

            migrationBuilder.Sql(sql);
        }
    }
}
