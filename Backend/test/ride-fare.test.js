const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

// Exercise the actual service, with explicit offline substitutes for external dependencies.
const source = fs.readFileSync(path.join(__dirname, "../services/ride.service.js"), "utf8");
function loadService(route) {
  const calls = [];
  const module = { exports: {} };
  const dependencies = {
    "../models/captain.model": {},
    "../models/ride.model": {
      create(data) {
        calls.push(data);
        return Promise.resolve(data);
      },
    },
    "./map.service": { getDistanceTime: async () => route },
    crypto: { randomInt: () => 123456 },
  };
  vm.runInNewContext(source, {
    module,
    require(name) {
      assert.ok(Object.hasOwn(dependencies, name), "Unexpected dependency: " + name);
      return dependencies[name];
    },
  });
  return { service: module.exports, calls };
}

test("existing fare formula and rounding stay unchanged", async () => {
  const route = { distance: { value: 2500 }, duration: { value: 900 } };
  const { service } = loadService(route);
  const result = await service.getFare("A", "B");
  assert.equal(result.fare.auto, 85);
  assert.equal(result.fare.car, 133);
  assert.equal(result.fare.bike, 63);
  assert.equal(result.distanceTime, route);
});

test("valid zero distance and duration use the base fares", async () => {
  const { service } = loadService({ distance: { value: 0 }, duration: { value: 0 } });
  const result = await service.getFare("A", "B");
  assert.equal(result.fare.auto, 30);
  assert.equal(result.fare.car, 50);
  assert.equal(result.fare.bike, 20);
});

const valid = { distance: { value: 1000 }, duration: { value: 120 } };
for (const [label, route] of [
  ["missing route", null],
  ["missing distance", { duration: valid.duration }],
  ["missing duration", { distance: valid.distance }],
  ["negative distance", { ...valid, distance: { value: -1 } }],
  ["negative duration", { ...valid, duration: { value: -1 } }],
  ["numeric string", { ...valid, distance: { value: "1000" } }],
  ["null duration", { ...valid, duration: { value: null } }],
  ["nonfinite distance", { ...valid, distance: { value: Infinity } }],
  ["NaN duration", { ...valid, duration: { value: NaN } }],
]) {
  test("rejects " + label + " before calculating a fare or creating a ride", async () => {
    const { service, calls } = loadService(route);
    await assert.rejects(service.getFare("A", "B"), /Unable to calculate fare from the route/);
    await assert.rejects(service.createRide({
      user: "synthetic-user", pickup: "A", destination: "B", vehicleType: "bike",
    }), /Error occured while creating ride/);
    assert.equal(calls.length, 0);
  });
}

test("valid ride still uses the selected existing fare and original route values", async () => {
  const { service, calls } = loadService(valid);
  const ride = await service.createRide({
    user: "synthetic-user", pickup: "A", destination: "B", vehicleType: "bike",
  });
  assert.equal(calls.length, 1);
  assert.equal(ride.fare, 31);
  assert.equal(ride.distance, 1000);
  assert.equal(ride.duration, 120);
});
