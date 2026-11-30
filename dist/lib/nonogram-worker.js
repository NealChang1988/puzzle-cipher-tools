import { solveNonogram } from "./nonogram.js";

self.onmessage = (event) => {
  const data = event.data || {};
  const result = solveNonogram(data.rows || [], data.cols || []);
  self.postMessage({ id: data.id, result });
};
