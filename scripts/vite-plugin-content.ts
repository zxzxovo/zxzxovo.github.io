import path from "node:path";
import type { Plugin } from "vite";
import { loadAllContent, type LoadedRawContent } from "./content-loader";

const VIRTUAL_MODULE_ID = "virtual:site-content";
const RESOLVED_VIRTUAL_ID = "\0" + VIRTUAL_MODULE_ID;
const POST_BODY_PREFIX = "virtual:post-body/";
const RESOLVED_POST_BODY_PREFIX = "\0" + POST_BODY_PREFIX;

export function contentPlugin(): Plugin {
  let rootDir = process.cwd();
  let cachedPromise: Promise<LoadedRawContent> | null = null;

  const getLoaded = () => {
    if (!cachedPromise) {
      cachedPromise = loadAllContent(rootDir);
    }
    return cachedPromise;
  };

  return {
    name: "vite-plugin-site-content",

    configResolved(config) {
      rootDir = config.root;
    },

    buildStart() {
      cachedPromise = null;
    },

    resolveId(id) {
      if (id === VIRTUAL_MODULE_ID) {
        return RESOLVED_VIRTUAL_ID;
      }
      if (id.startsWith(POST_BODY_PREFIX)) {
        return "\0" + id;
      }
      return null;
    },

    async load(id, options) {
      if (id.startsWith(RESOLVED_POST_BODY_PREFIX)) {
        const loaded = await getLoaded();
        const index = Number(id.slice(RESOLVED_POST_BODY_PREFIX.length));
        const post = loaded.posts[index];
        if (!post) {
          throw new Error(`Unknown post body chunk index: ${index}`);
        }
        return `export default ${JSON.stringify(post.html)};`;
      }

      if (id !== RESOLVED_VIRTUAL_ID) return null;

      const loaded = await getLoaded();
      const isSsr = Boolean(options?.ssr);

      // Collect unique asset paths to emit proper Vite static imports so images are bundled & hashed
      const assetMap = new Map<string, string>();
      const registerAsset = (assetPath: string): string => {
        const existing = assetMap.get(assetPath);
        if (existing) return existing;
        const ident = `__asset_${assetMap.size}`;
        assetMap.set(assetPath, ident);
        return ident;
      };

      const avatarIdent = registerAsset(loaded.avatarAssetPath);

      const postAssetIdents = new Map<string, string>();
      for (const post of loaded.posts) {
        if (post.coverAssetPath) {
          postAssetIdents.set(post.slug, registerAsset(post.coverAssetPath));
        }
      }

      const projectAssetIdents = new Map<string, string>();
      for (const project of loaded.projects) {
        if (project.coverAssetPath) {
          projectAssetIdents.set(project.slug, registerAsset(project.coverAssetPath));
        }
      }

      const imports = Array.from(assetMap.entries())
        .map(([assetPath, ident]) => `import ${ident} from ${JSON.stringify(assetPath)};`)
        .join("\n");

      // Strip full HTML from main client bundle; each post body is loaded lazily on demand
      const serializablePosts = loaded.posts.map(
        ({ coverAssetPath: _c, html: _h, ...meta }) => meta,
      );
      const serializableProjects = loaded.projects.map(({ coverAssetPath: _c, ...rest }) => rest);

      const postAssignments = Array.from(postAssetIdents.entries())
        .map(([slug, ident]) => `  [${JSON.stringify(slug)}]: ${ident},`)
        .join("\n");

      const projectAssignments = Array.from(projectAssetIdents.entries())
        .map(([slug, ident]) => `  [${JSON.stringify(slug)}]: ${ident},`)
        .join("\n");

      const postLoaders = loaded.posts
        .map(
          (post, idx) =>
            `  [${JSON.stringify(post.slug)}]: () => import(${JSON.stringify(`${POST_BODY_PREFIX}${idx}`)}).then((m) => m.default),`,
        )
        .join("\n");

      const ssrBodyBlock = isSsr
        ? `const __ssrBodies = ${JSON.stringify(
            Object.fromEntries(loaded.posts.map((p) => [p.slug, p.html])),
          )};
const getSsrPostHtml = (slug) => __ssrBodies[slug];`
        : `const getSsrPostHtml = undefined;`;

      return `${imports}

const __postCovers = {
${postAssignments}
};

const __projectCovers = {
${projectAssignments}
};

const __postBodyLoaders = {
${postLoaders}
};

${ssrBodyBlock}

async function loadPostHtml(slug) {
  const loader = __postBodyLoaders[slug];
  if (!loader) return "";
  return loader();
}

const __profile = ${JSON.stringify(loaded.profile)};
__profile.author.avatar = ${avatarIdent};

const __posts = ${JSON.stringify(serializablePosts)}.map((post) => ({
  ...post,
  cover: __postCovers[post.slug] ?? post.cover,
}));

const __projects = ${JSON.stringify(serializableProjects)}.map((project) => ({
  ...project,
  cover: __projectCovers[project.slug] ?? project.cover,
}));

const content = {
  profile: __profile,
  homeHtml: ${JSON.stringify(loaded.homeHtml)},
  resume: ${JSON.stringify(loaded.resume)},
  posts: __posts,
  categories: ${JSON.stringify(loaded.categories)},
  tags: ${JSON.stringify(loaded.tags)},
  projects: __projects,
  friends: ${JSON.stringify(loaded.friends)},
  searchIndex: ${JSON.stringify(loaded.searchIndex)},
  getSsrPostHtml,
  loadPostHtml,
};

export default content;
`;
    },

    configureServer(server) {
      const contentDir = path.resolve(rootDir, "content");
      server.watcher.add(contentDir);
      server.watcher.on("all", (_event, changedPath) => {
        if (changedPath.startsWith(contentDir)) {
          cachedPromise = null;
          for (const mod of server.moduleGraph.idToModuleMap.values()) {
            if (
              mod.id === RESOLVED_VIRTUAL_ID ||
              (mod.id && mod.id.startsWith(RESOLVED_POST_BODY_PREFIX))
            ) {
              server.moduleGraph.invalidateModule(mod);
            }
          }
          server.ws.send({ type: "full-reload" });
        }
      });
    },
  };
}
