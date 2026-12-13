import React from "react";
import "@fontsource-variable/dm-sans";
import ReactDOM from "react-dom/client";
import { ChakraProvider, extendTheme, type StyleFunctionProps } from "@chakra-ui/react";

import App from "./App.tsx";

// light / dark value picker for style functions
const mode = (light: string, dark: string) => (p: StyleFunctionProps) =>
  p.colorMode === "dark" ? dark : light;

const theme = extendTheme({
  config: {
    initialColorMode: "light",
    useSystemColorMode: false,
  },
  fonts: {
    heading: `"DM Sans Variable", "DM Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`,
    body: `"DM Sans Variable", "DM Sans", ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`,
    mono: `ui-monospace, "SF Mono", Menlo, Consolas, monospace`,
  },
  colors: {
    gray: { 900: "#0b1220", 800: "#111a2b", 750: "#162135", 700: "#1e2a40" },
    blue: { 50: "#eef4ff", 100: "#dcebff", 200: "#bbd6fb", 300: "#7fb0f8", 400: "#4a8ff5", 500: "#1d6ef5", 600: "#165fd9", 700: "#124db2", 800: "#0f3d8c", 900: "#0b2c66" },
  },
  styles: {
    global: (props: StyleFunctionProps) => ({
      body: {
        bg: mode("#f5f9ff", "#070d18")(props),
        color: mode("#0f172a", "#e6ecf5")(props),
        WebkitFontSmoothing: "antialiased",
      },
    }),
  },
  components: {
    Button: { baseStyle: { rounded: "lg", fontWeight: "semibold" } },
    Select: {
      defaultProps: { focusBorderColor: "blue.400" },
      variants: { outline: { field: { rounded: "lg" } } },
    },
    Slider: {
      baseStyle: (props: StyleFunctionProps) => ({
        track: { h: "6px", rounded: "full", bg: mode("gray.200", "whiteAlpha.200")(props) },
        thumb: {
          w: "18px",
          h: "18px",
          bg: "white",
          border: "2px solid",
          borderColor: mode(`${props.colorScheme}.500`, `${props.colorScheme}.300`)(props),
          boxShadow: "0 1px 3px rgba(0,0,0,0.25)",
          _focusVisible: { boxShadow: "0 0 0 4px rgba(66,153,225,0.35)" },
        },
      }),
    },
  },
});

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <ChakraProvider theme={theme}>
      <App />
    </ChakraProvider>
  </React.StrictMode>
);
