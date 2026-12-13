import React from "react";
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
    heading: `Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`,
    body: `Inter, ui-sans-serif, system-ui, -apple-system, "Segoe UI", Roboto, sans-serif`,
    mono: `ui-monospace, "SF Mono", Menlo, Consolas, monospace`,
  },
  colors: {
    gray: { 900: "#111318", 800: "#1a1d24", 750: "#20242c", 700: "#2a2f39" },
  },
  styles: {
    global: (props: StyleFunctionProps) => ({
      body: {
        bg: mode("#f4f5f7", "#0e1014")(props),
        color: mode("gray.800", "gray.100")(props),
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
