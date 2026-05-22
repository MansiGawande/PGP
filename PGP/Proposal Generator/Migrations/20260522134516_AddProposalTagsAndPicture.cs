using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Proposal_Generator.Migrations
{
    /// <inheritdoc />
    public partial class AddProposalTagsAndPicture : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "IndustryVertical",
                table: "ProposalRequests",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "ServiceLine",
                table: "ProposalRequests",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);

            migrationBuilder.AddColumn<string>(
                name: "Geography",
                table: "ProposalRequests",
                type: "nvarchar(100)",
                maxLength: 100,
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(name: "IndustryVertical", table: "ProposalRequests");
            migrationBuilder.DropColumn(name: "ServiceLine",      table: "ProposalRequests");
            migrationBuilder.DropColumn(name: "Geography",        table: "ProposalRequests");
        }
    }
}
