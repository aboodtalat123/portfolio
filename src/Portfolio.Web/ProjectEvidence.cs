namespace Portfolio.Web;

public enum EvidenceVerification { Unverified, Verified }
public enum EvidencePublication { Private, Pending, Approved }

public sealed record ProjectEvidence(
    string Id,
    string ProjectSlug,
    LocalText Claim,
    Uri Source,
    string Version,
    DateOnly? VerifiedOn,
    EvidenceVerification Verification,
    EvidencePublication Publication,
    LocalText Limitations)
{
    public bool CanPublish => Verification == EvidenceVerification.Verified &&
        Publication == EvidencePublication.Approved &&
        VerifiedOn.HasValue && Source.IsAbsoluteUri && Source.Scheme == Uri.UriSchemeHttps &&
        string.IsNullOrEmpty(Source.UserInfo) && string.IsNullOrEmpty(Source.Query) &&
        !string.IsNullOrWhiteSpace(Version) &&
        !string.IsNullOrWhiteSpace(Claim.English) && !string.IsNullOrWhiteSpace(Claim.Arabic) &&
        !string.IsNullOrWhiteSpace(Limitations.English) && !string.IsNullOrWhiteSpace(Limitations.Arabic);
}
