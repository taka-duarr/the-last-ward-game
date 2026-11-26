import "./style.css";
import { Game } from "./core/Game";
import { detectLocale, setLocale, t } from "./i18n";
import { showFatal } from "./ui/Menus";

setLocale(detectLocale(window.location.search));
document.documentElement.lang = detectLocale(window.location.search);

const canvas = document.getElementById("render-canvas") as HTMLCanvasElement;
const ui = document.getElementById("ui") as HTMLElement;

try {
  const game = new Game(canvas, ui);
  if (import.meta.env.DEV) {
    // Handle for manual debugging and browser tests.
    (window as unknown as { __game: Game }).__game = game;
  }
} catch (err) {
  console.error(err);
  showFatal(ui, t("error.webgl"));
}
