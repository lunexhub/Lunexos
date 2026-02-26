import path from "path";
import { fileURLToPath } from "url";
import { createRequire } from "module";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const require = createRequire(import.meta.url);

export default {
  plugins: [
    require(path.resolve(__dirname, "node_modules/tailwindcss"))({}),
    require(path.resolve(__dirname, "node_modules/autoprefixer"))({}),
  ],
};
