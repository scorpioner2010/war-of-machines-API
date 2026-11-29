using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using RavApi.Data;

namespace RavApi.Migrations
{
    [DbContext(typeof(AppDbContext))]
    [Migration("20261129150000_RenameN16WhitecapToN4Whitecap")]
    public sealed class RenameN16WhitecapToN4Whitecap : Migration
    {
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DO $$
                DECLARE
                    current_name text;
                BEGIN
                    SELECT "Name" INTO current_name
                    FROM "Vehicles"
                    WHERE "Code" = 'nv_l1_starter'
                    FOR UPDATE;

                    IF NOT FOUND THEN
                        RAISE EXCEPTION 'Nova starter vehicle code nv_l1_starter was not found; refusing rename.';
                    END IF;

                    IF current_name = 'N-4 Whitecap' THEN
                        NULL;
                    ELSIF current_name = 'N-16 Whitecap' THEN
                        UPDATE "Vehicles"
                        SET "Name" = 'N-4 Whitecap'
                        WHERE "Code" = 'nv_l1_starter';
                    ELSE
                        RAISE EXCEPTION 'Nova starter name differs from N-16 Whitecap; refusing rename.';
                    END IF;
                END $$;
                """);
        }

        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.Sql("""
                DO $$
                DECLARE
                    current_name text;
                BEGIN
                    SELECT "Name" INTO current_name
                    FROM "Vehicles"
                    WHERE "Code" = 'nv_l1_starter'
                    FOR UPDATE;

                    IF NOT FOUND THEN
                        RAISE EXCEPTION 'Nova starter vehicle code nv_l1_starter was not found; refusing rollback.';
                    END IF;

                    IF current_name = 'N-16 Whitecap' THEN
                        NULL;
                    ELSIF current_name = 'N-4 Whitecap' THEN
                        UPDATE "Vehicles"
                        SET "Name" = 'N-16 Whitecap'
                        WHERE "Code" = 'nv_l1_starter';
                    ELSE
                        RAISE EXCEPTION 'Nova starter name differs from N-4 Whitecap; refusing rollback.';
                    END IF;
                END $$;
                """);
        }
    }
}
