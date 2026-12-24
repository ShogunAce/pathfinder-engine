import "../../src/fonts";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import "./styles.css";
import "./scene/scene.css";
createRoot(document.getElementById("root")!).render(<App />);
