const requiredSlugs = [
  "dr-solution", "fairaid-gaza", "level-up-pos", "reusable-site-ai",
  "siteaware-ai", "tebiha", "video-goals-extractor", "wesal-mabrouk"
];
const guid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const requiredText = ["title", "category", "summary", "challenge", "solution", "role", "outcome"];
const projectFields = new Set(["id", "slug", ...requiredText, "completedYear", "isFeatured", "previewUrl", "repositoryUrl", "media", "technologies"]);
const nonempty = value => typeof value === "string" && value.trim().length > 0;
const profileFields = ["identity", "profession", "bio"];
const editorialFields = ["founder", "experience", "education"];

function validProjects(projects) {
  return Array.isArray(projects) &&
    requiredSlugs.every(required => projects.some(project => project?.slug === required)) &&
    new Set(projects.map(project => project?.slug)).size === projects.length &&
    new Set(projects.map(project => project?.id)).size === projects.length &&
    projects.every(project => project && Object.keys(project).every(key => projectFields.has(key)) &&
      guid.test(project.id) && slug.test(project.slug) && requiredText.every(field => nonempty(project[field])) &&
      Number.isInteger(project.completedYear) && project.completedYear >= 0 && typeof project.isFeatured === "boolean" &&
      Array.isArray(project.technologies) && project.technologies.every(nonempty) &&
      Array.isArray(project.media) && project.media.every(media =>
        media && /^\/media\/[A-Za-z0-9._/-]+$/.test(media.path) && !media.path.includes("..") &&
        typeof media.isThumbnail === "boolean" && Number.isInteger(media.sortOrder)));
}

export function validateSnapshot(data) {
  if (data.schemaVersion !== 1 || !validProjects(data.en) || !validProjects(data.ar) ||
      JSON.stringify(data.en.map(item => [item.slug,item.id])) !== JSON.stringify(data.ar.map(item => [item.slug,item.id])))
    throw new Error("Invalid bilingual knowledge snapshot");
  if ((data.releaseId !== undefined || data.digest !== undefined) &&
      (!guid.test(data.releaseId) || !/^[0-9a-f]{64}$/.test(data.digest)))
    throw new Error("Invalid publication version");
  const english = data.profile?.en;
  const arabic = data.profile?.ar;
  if (!english || !arabic || ![english, arabic].every(profile =>
      profileFields.every(field => nonempty(profile[field])) &&
      Object.keys(profile).every(field => profileFields.includes(field) || editorialFields.includes(field))) ||
      !editorialFields.every(field =>
        (!(field in english) && !(field in arabic)) || (nonempty(english[field]) && nonempty(arabic[field]))))
    throw new Error("Incomplete localized profile");
  if ((data.skills !== undefined || data.releaseId !== undefined) &&
      (!Array.isArray(data.skills) || !data.skills.length ||
        !data.skills.every(item => item && Object.keys(item).length === 2 && nonempty(item.en) && nonempty(item.ar))))
    throw new Error("Invalid skills");
  if (data.releaseId !== undefined) {
    const ids = new Map(data.en.map(project => [project.slug, project.id]));
    if (!data.aliases || typeof data.aliases !== "object" || Array.isArray(data.aliases) ||
      !Object.entries(data.aliases).every(([path, canonical]) =>
        /^\/work\/[a-z0-9]+(?:-[a-z0-9]+)*$/.test(path) && ids.has(canonical) &&
        (!ids.has(path.slice(6)) || path.slice(6) === canonical)))
      throw new Error("Invalid aliases");
    for (const notes of [data.features, data.architecture]) {
      if (!Array.isArray(notes) || !notes.every(note =>
        Object.keys(note).every(key => ["projectSlug","id","en","ar"].includes(key)) &&
        ids.has(note.projectSlug) && nonempty(note.id) && nonempty(note.en) && nonempty(note.ar)))
        throw new Error("Invalid feature or architecture notes");
    }
    const allowedEvidence = new Set(["projectId","projectSlug","sourceId","anchor","claimEn","claimAr",
      "limitEn","limitAr","sourceUrl","sourceVersion","verifiedOn"]);
    if (!Array.isArray(data.evidence) || new Set(data.evidence.map(item => item.sourceId)).size !== data.evidence.length ||
        !data.evidence.every(item => {
          if (!Object.keys(item).every(key => allowedEvidence.has(key)) || !ids.has(item.projectSlug) ||
              ids.get(item.projectSlug) !== item.projectId || !slug.test(item.sourceId) ||
              item.anchor !== "evidence-" + item.sourceId ||
              !["claimEn","claimAr","limitEn","limitAr","sourceVersion"].every(field => nonempty(item[field])) ||
              !/^\d{4}-\d{2}-\d{2}$/.test(item.verifiedOn)) return false;
          try {
            const source = new URL(item.sourceUrl);
            return source.protocol === "https:" && !source.username && !source.password && !source.search &&
              !source.port && source.hostname.includes(".") && !/^[0-9.]+$/.test(source.hostname) &&
              !/(^|\.)(local|localhost|internal|test|invalid)$/.test(source.hostname);
          } catch { return false; }
        }))
      throw new Error("Invalid approved evidence projection");
  }
  return data;
}
