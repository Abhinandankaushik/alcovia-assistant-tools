export function callTool(req, res) {
  const { store } = req.app.locals;
  const data = req.tool.handler({ store, data: store.data, caller: req.caller }, req.args);
  res.json({ ok: true, data });
}
