const Fastify = require("fastify");
const fastify = Fastify({ logger: true });

let items = [{ id: 1, name: "item-one" }];

fastify.get("/items", async () => items);

fastify.get("/items/:id", async (request, reply) => {
  const it = items.find((i) => i.id === Number(request.params.id));
  if (!it) return reply.code(404).send({ error: "not found" });
  return it;
});

fastify.post("/items", async (request, reply) => {
  const id = items.length ? items[items.length - 1].id + 1 : 1;
  const obj = { id, name: request.body?.name || `item-${id}` };
  items.push(obj);
  reply.code(201).send(obj);
});

fastify.put("/items/:id", async (request, reply) => {
  const idx = items.findIndex((i) => i.id === Number(request.params.id));
  if (idx === -1) return reply.code(404).send({ error: "not found" });
  items[idx] = { ...items[idx], name: request.body?.name || items[idx].name };
  return items[idx];
});

fastify.delete("/items/:id", async (request, reply) => {
  items = items.filter((i) => i.id !== Number(request.params.id));
  reply.code(204).send();
});

const start = async () => {
  try {
    await fastify.listen({ port: process.env.PORT || 3000, host: "0.0.0.0" });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
};
start();
