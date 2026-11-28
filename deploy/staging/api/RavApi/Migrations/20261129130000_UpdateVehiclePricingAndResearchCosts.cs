using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using RavApi.Data;

namespace RavApi.Migrations
{
    [DbContext(typeof(AppDbContext))]
    [Migration("20261129130000_UpdateVehiclePricingAndResearchCosts")]
    public sealed class UpdateVehiclePricingAndResearchCosts : Migration
    {
        private const string PriceRowsJson = """
        [
          {"Code":"ia_l2_scout","Name":"TZ-23 101F","Level":2,"IsVisible":true,"OldCost":5000,"NewCost":45300},
          {"Code":"ia_l2_guardian","Name":"TZ-42","Level":2,"IsVisible":true,"OldCost":9000,"NewCost":53800},
          {"Code":"ia_l2_colossus","Name":"YUG Titan","Level":2,"IsVisible":true,"OldCost":15000,"NewCost":59700},
          {"Code":"ia_l3_scout_wraith","Name":"R30-Halberd","Level":3,"IsVisible":false,"OldCost":22000,"NewCost":98600},
          {"Code":"ia_l3_guardian_warder","Name":"BR-174 Deadlock","Level":3,"IsVisible":false,"OldCost":24000,"NewCost":100400},
          {"Code":"ia_l3_guardian_rampart","Name":"BR-160","Level":3,"IsVisible":false,"OldCost":27000,"NewCost":108700},
          {"Code":"ia_l3_colossus_mastodon","Name":"R42-Glaive 7B","Level":3,"IsVisible":false,"OldCost":36000,"NewCost":116800},
          {"Code":"ia_l4_guardian_citadel","Name":"Blackline-09 Mk. II","Level":4,"IsVisible":false,"OldCost":44000,"NewCost":198700},
          {"Code":"ia_l4_colossus_dreadnought","Name":"V-88/R Northstar","Level":4,"IsVisible":false,"OldCost":56000,"NewCost":219400},
          {"Code":"nv_l2_scout","Name":"N-17","Level":2,"IsVisible":true,"OldCost":5000,"NewCost":46700},
          {"Code":"nv_l2_guardian","Name":"ARGUS-7B","Level":2,"IsVisible":true,"OldCost":9000,"NewCost":51900},
          {"Code":"nv_l2_colossus","Name":"Cormorant 8C","Level":2,"IsVisible":true,"OldCost":15000,"NewCost":57600},
          {"Code":"nv_l3_scout_rift","Name":"VX-44/2","Level":3,"IsVisible":false,"OldCost":22000,"NewCost":90500},
          {"Code":"nv_l3_scout_specter","Name":"ZR-22 Knifepoint","Level":3,"IsVisible":false,"OldCost":25000,"NewCost":94700},
          {"Code":"nv_l4_scout_horizon","Name":"77-V Seeker","Level":4,"IsVisible":false,"OldCost":47000,"NewCost":161300},
          {"Code":"nv_l3_guardian_prism","Name":"P-8 Null Compass","Level":3,"IsVisible":false,"OldCost":26000,"NewCost":102300},
          {"Code":"nv_l3_colossus_harrow","Name":"S-404 Firebreak","Level":3,"IsVisible":false,"OldCost":35000,"NewCost":112500},
          {"Code":"nv_l3_colossus_oblivion","Name":"A-93 Graveward","Level":3,"IsVisible":false,"OldCost":39000,"NewCost":119600},
          {"Code":"nv_l4_colossus_eclipse","Name":"M-03 Sundown","Level":4,"IsVisible":false,"OldCost":60000,"NewCost":229600}
        ]
        """;

        private const string ResearchRowsJson = """
        [
          {"PredecessorCode":"ia_l1_starter","SuccessorCode":"ia_l2_scout","OldXp":400,"NewXp":920},
          {"PredecessorCode":"ia_l2_scout","SuccessorCode":"ia_l2_guardian","OldXp":700,"NewXp":1230},
          {"PredecessorCode":"ia_l2_guardian","SuccessorCode":"ia_l2_colossus","OldXp":1000,"NewXp":1470},
          {"PredecessorCode":"ia_l1_starter","SuccessorCode":"ia_l3_guardian_rampart","OldXp":2600,"NewXp":2760},
          {"PredecessorCode":"ia_l3_guardian_rampart","SuccessorCode":"ia_l3_guardian_warder","OldXp":2200,"NewXp":2380},
          {"PredecessorCode":"ia_l3_guardian_warder","SuccessorCode":"ia_l3_scout_wraith","OldXp":1800,"NewXp":2470},
          {"PredecessorCode":"ia_l3_guardian_rampart","SuccessorCode":"ia_l3_colossus_mastodon","OldXp":3200,"NewXp":2720},
          {"PredecessorCode":"ia_l3_colossus_mastodon","SuccessorCode":"ia_l4_colossus_dreadnought","OldXp":6200,"NewXp":7640},
          {"PredecessorCode":"ia_l4_colossus_dreadnought","SuccessorCode":"ia_l4_guardian_citadel","OldXp":5000,"NewXp":7120},
          {"PredecessorCode":"nv_l1_starter","SuccessorCode":"nv_l2_scout","OldXp":400,"NewXp":970},
          {"PredecessorCode":"nv_l2_scout","SuccessorCode":"nv_l2_guardian","OldXp":700,"NewXp":1180},
          {"PredecessorCode":"nv_l2_guardian","SuccessorCode":"nv_l2_colossus","OldXp":1000,"NewXp":1420},
          {"PredecessorCode":"nv_l2_colossus","SuccessorCode":"nv_l3_scout_specter","OldXp":2200,"NewXp":2350},
          {"PredecessorCode":"nv_l1_starter","SuccessorCode":"nv_l3_guardian_prism","OldXp":2400,"NewXp":2560},
          {"PredecessorCode":"nv_l3_guardian_prism","SuccessorCode":"nv_l3_scout_rift","OldXp":1700,"NewXp":2310},
          {"PredecessorCode":"nv_l3_scout_rift","SuccessorCode":"nv_l4_colossus_eclipse","OldXp":6500,"NewXp":7920},
          {"PredecessorCode":"nv_l3_scout_rift","SuccessorCode":"nv_l4_scout_horizon","OldXp":4800,"NewXp":6240},
          {"PredecessorCode":"nv_l1_starter","SuccessorCode":"nv_l3_colossus_oblivion","OldXp":3600,"NewXp":2790},
          {"PredecessorCode":"nv_l3_colossus_oblivion","SuccessorCode":"nv_l3_colossus_harrow","OldXp":3000,"NewXp":2630}
        ]
        """;

        protected override void Up(MigrationBuilder migrationBuilder)
        {
            ApplyPricingAndResearchCosts(migrationBuilder, reverse: false);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            ApplyPricingAndResearchCosts(migrationBuilder, reverse: true);
        }

        private static void ApplyPricingAndResearchCosts(MigrationBuilder migrationBuilder, bool reverse)
        {
            var expectedCostColumn = reverse ? "\"NewCost\"" : "\"OldCost\"";
            var targetCostColumn = reverse ? "\"OldCost\"" : "\"NewCost\"";
            var expectedXpColumn = reverse ? "\"NewXp\"" : "\"OldXp\"";
            var targetXpColumn = reverse ? "\"OldXp\"" : "\"NewXp\"";
            var escapedPriceRows = PriceRowsJson.Replace("'", "''", StringComparison.Ordinal);
            var escapedResearchRows = ResearchRowsJson.Replace("'", "''", StringComparison.Ordinal);

            var sql = $"""
                CREATE TEMP TABLE "_RavVehiclePriceChanges" ON COMMIT DROP AS
                SELECT *
                FROM jsonb_to_recordset('{escapedPriceRows}'::jsonb)
                    AS entry("Code" text, "Name" text, "Level" integer, "IsVisible" boolean, "OldCost" integer, "NewCost" integer);

                CREATE TEMP TABLE "_RavResearchXpChanges" ON COMMIT DROP AS
                SELECT *
                FROM jsonb_to_recordset('{escapedResearchRows}'::jsonb)
                    AS entry("PredecessorCode" text, "SuccessorCode" text, "OldXp" integer, "NewXp" integer);

                DO $$
                BEGIN
                    IF (SELECT COUNT(*) FROM "_RavVehiclePriceChanges") <> 19
                       OR (SELECT COUNT(*) FROM "Vehicles" v JOIN "_RavVehiclePriceChanges" p ON p."Code" = v."Code") <> 19 THEN
                        RAISE EXCEPTION 'Vehicle catalog differs from the reviewed 19-code price set; refusing update.';
                    END IF;
                    IF EXISTS (
                        SELECT 1
                        FROM "_RavVehiclePriceChanges" p
                        JOIN "Vehicles" v ON v."Code" = p."Code"
                        WHERE v."Name" <> p."Name"
                           OR v."Level" <> p."Level"
                           OR v."IsVisible" IS DISTINCT FROM p."IsVisible"
                           OR v."PurchaseCost" <> p.{expectedCostColumn}
                    ) THEN
                        RAISE EXCEPTION 'Vehicle name, level, visibility, or current purchase cost differs from the reviewed state; refusing update.';
                    END IF;
                    IF (SELECT COUNT(*) FROM "VehicleResearchRequirements") <> 19
                       OR (SELECT COUNT(*) FROM "_RavResearchXpChanges") <> 19 THEN
                        RAISE EXCEPTION 'Research tree differs from the reviewed 19-edge set; refusing update.';
                    END IF;
                    IF (SELECT COUNT(*)
                        FROM "VehicleResearchRequirements" r
                        JOIN "Vehicles" p ON p."Id" = r."PredecessorVehicleId"
                        JOIN "Vehicles" s ON s."Id" = r."SuccessorVehicleId"
                        JOIN "_RavResearchXpChanges" x ON x."PredecessorCode" = p."Code" AND x."SuccessorCode" = s."Code") <> 19 THEN
                        RAISE EXCEPTION 'Research links differ from the reviewed 19-edge set; refusing update.';
                    END IF;
                    IF EXISTS (
                        SELECT 1
                        FROM "VehicleResearchRequirements" r
                        JOIN "Vehicles" p ON p."Id" = r."PredecessorVehicleId"
                        JOIN "Vehicles" s ON s."Id" = r."SuccessorVehicleId"
                        JOIN "_RavResearchXpChanges" x ON x."PredecessorCode" = p."Code" AND x."SuccessorCode" = s."Code"
                        WHERE r."RequiredXpOnPredecessor" <> x.{expectedXpColumn}
                    ) THEN
                        RAISE EXCEPTION 'Current research XP differs from the reviewed state; refusing update.';
                    END IF;
                END $$;

                UPDATE "Vehicles" v
                SET "PurchaseCost" = p.{targetCostColumn}
                FROM "_RavVehiclePriceChanges" p
                WHERE v."Code" = p."Code";

                UPDATE "VehicleResearchRequirements" r
                SET "RequiredXpOnPredecessor" = x.{targetXpColumn}
                FROM "_RavResearchXpChanges" x
                JOIN "Vehicles" p ON p."Code" = x."PredecessorCode"
                JOIN "Vehicles" s ON s."Code" = x."SuccessorCode"
                WHERE r."PredecessorVehicleId" = p."Id"
                  AND r."SuccessorVehicleId" = s."Id";
                """;

            migrationBuilder.Sql(sql);
        }
    }
}
