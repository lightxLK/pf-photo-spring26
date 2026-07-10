import { defineConfig } from 'vite';

const isGitHubPages = process.env.GITHUB_PAGES === 'true';

export default defineConfig({
  base: isGitHubPages ? '/pf-photo-spring26/' : '/',
  server: {
    watch: {
      /* dossier des originaux : lourds et parfois verrouillés par un éditeur photo —
         le serveur n'a pas besoin de le surveiller (seuls public/ et src/ comptent) */
      ignored: ["**/chef-d'oeuvres/**"],
    },
  },
});
