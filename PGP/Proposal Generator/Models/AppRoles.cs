namespace Proposal_Generator.Models
{
    public static class AppRoles
    {
        public const string Admin = "Admin";
        public const string SalesRepresentative = "SalesRepresentative";
        public const string SolutionArchitect = "SolutionArchitect";

        public static readonly string[] AssignableByAdmin =
        [
            SalesRepresentative,
            SolutionArchitect
        ];
    }
}
