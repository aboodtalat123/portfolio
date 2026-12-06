const requiredSlugs = [
  "dr-solution", "fairaid-gaza", "level-up-pos", "reusable-site-ai",
  "siteaware-ai", "tebiha", "video-goals-extractor", "wesal-mabrouk"
];
const guid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const requiredText = ["title", "category", "summary", "challenge", "solution", "role", "outcome"];
const projectFields = new Set(["id", "slug", ...requiredText, "completedYear", "isFeatured", "previewUrl", "repositoryUrl", "media", "technologies"]);
const nonempty = value => typeof value === "string" && value.trim().length > 0;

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
  return data;
}
