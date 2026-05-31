import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": "/src",
      "@app": "/src/app",
      "@assets": "/src/assets",
      "@modules": "/src/modules",
      "@shared": "/src/shared",
    },
  },
  build: {
    rolldownOptions: {
      output: {
        codeSplitting: {
          maxSize: 450000,
          groups: [
            {
              name: "vendor-react",
              test: /[\\/]node_modules[\\/](react|react-dom|react-router-dom)[\\/]/,
            },
            {
              name: "vendor-antd",
              test: /[\\/]node_modules[\\/](@ant-design|antd|rc-)[\\/]/,
            },
            {
              name: "vendor-query",
              test: /[\\/]node_modules[\\/]@tanstack[\\/]react-query[\\/]/,
            },
          ],
        },
      },
    },
  },
});
