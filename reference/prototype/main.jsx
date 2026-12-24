import { createRoot } from "react-dom/client";
import { App } from "./App.jsx";

// Новая версия страницы открывается на том же экране и с тем же черновиком
const hot = window.claude?.hot;
const start = (data) => createRoot(document.getElementById("root")).render(<App saved={data?.view} />);
hot?.snapshot?.(() => ({ view: App.view }));
if (hot?.ready) hot.ready(start);
else start(hot?.data);
