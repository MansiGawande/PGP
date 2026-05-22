using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Proposal_Generator.Models;

namespace Proposal_Generator.Data
{
    public class AppDbContext : IdentityDbContext<ApplicationUser>
    {
        public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

        public DbSet<ProposalRequest> ProposalRequests { get; set; }
        public DbSet<ProposalDocument> ProposalDocuments { get; set; }

        protected override void OnModelCreating(ModelBuilder builder)
        {
            base.OnModelCreating(builder);

            builder.Entity<ProposalRequest>(entity =>
            {
                entity.HasKey(e => e.Id);

                entity.Property(e => e.ClientCompanyName).HasMaxLength(200).IsRequired();
                entity.Property(e => e.ClientContactName).HasMaxLength(200).IsRequired();
                entity.Property(e => e.ClientEmail).HasMaxLength(256).IsRequired();
                entity.Property(e => e.ProjectTitle).HasMaxLength(300).IsRequired();
                entity.Property(e => e.ProjectType).HasMaxLength(100).IsRequired();
                entity.Property(e => e.Industry).HasMaxLength(100).IsRequired();
                entity.Property(e => e.BudgetRange).HasColumnType("decimal(18,2)").IsRequired();
                entity.Property(e => e.TimelineExpectation).HasMaxLength(200);
                entity.Property(e => e.TechPreferences).HasMaxLength(300);
                entity.Property(e => e.Status).HasMaxLength(50).IsRequired().HasDefaultValue("Pending");
                entity.Property(e => e.CreatedAt).HasDefaultValueSql("GETUTCDATE()");

                entity.HasOne(e => e.CreatedBy)
                      .WithMany(u => u.ProposalRequests)
                      .HasForeignKey(e => e.CreatedByUserId)
                      .OnDelete(DeleteBehavior.Restrict);
            });

            builder.Entity<ProposalDocument>(entity =>
            {
                entity.HasKey(e => e.Id);

                entity.Property(e => e.FileName).HasMaxLength(255).IsRequired();
                entity.Property(e => e.FileType).HasMaxLength(50).IsRequired();
                entity.Property(e => e.FileUrl).HasMaxLength(500).IsRequired();
                entity.Property(e => e.UploadedAt).HasDefaultValueSql("GETUTCDATE()");

                entity.HasOne(e => e.ProposalRequest)
                      .WithMany(r => r.ProposalDocuments)
                      .HasForeignKey(e => e.ProposalRequestId)
                      .OnDelete(DeleteBehavior.Cascade);

                entity.HasOne(e => e.UploadedBy)
                      .WithMany(u => u.UploadedDocuments)
                      .HasForeignKey(e => e.UploadedById)
                      .OnDelete(DeleteBehavior.Restrict);
            });
        }
    }
}
