import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

createRoot(document.getElementById("root")!).render(
	<div className="fixed inset-0 safe-area overflow-hidden bg-background">
		<div className="h-full overflow-y-auto">
			<App />
		</div>
	</div>
);
