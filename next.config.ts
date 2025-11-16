import type { NextConfig } from "next";
import lingoCompiler from "lingo.dev/compiler";

const nextConfig: NextConfig = {
  turbopack: {},
  /* other config options here */
};

export default lingoCompiler.next({
  sourceLocale: "en",
  targetLocales: ["es", "fr", "de", "hi", "ja", "pt", "ru", "zh", "ar"],
})(nextConfig);
