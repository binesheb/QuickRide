const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "../services/ride.service.js"), "utf8");

// Isolated atomic conditional-write double, not a real database or socket.
function fixture(status = "accepted") {
  const ride = { _id: "ride", captain: "assigned", status, otp: "123456", user: "user" };
  const calls = [];
  const module = { exports: {} };
  const rideModel = {
    findOneAndUpdate(filter, update, options) {
      calls.push({ filter, update, options });
      assert.equal(options.new, true);
      let result = null;
      if (Object.entries(filter).every(([key, value]) => ride[key] === value)) {
        Object.assign(ride, update);
        result = { ...ride, user: { socketId: "synthetic" }, captain: { _id: ride.captain } };
      }
      const query = {
        populate() { return query; },
        select() { return Promise.resolve(result); },
      };
      return query;
    },
  };
  const dependencies = {
    "../models/captain.model": {},
    "../models/ride.model": rideModel,
    "./map.service": {},
    crypto: {},
  };
  vm.runInNewContext(source, {
    module,
    require(name) {
      assert.ok(Object.hasOwn(dependencies, name), "Unexpected dependency");
      return dependencies[name];
    },
  });
  return { service: module.exports, ride, calls };
}

const input = { rideId: "ride", otp: "123456", captain: { _id: "assigned" } };

test("assigned captain starts accepted ride with exact OTP and receives actual state", async () => {
  const { service, ride, calls } = fixture();
  const result = await service.startRide(input);
  assert.equal(result.status, "ongoing");
  assert.equal(ride.status, "ongoing");
  assert.equal(result.user.socketId, "synthetic");
  assert.equal(calls.length, 1);
  assert.deepEqual({ ...calls[0].filter }, {
    _id: "ride", captain: "assigned", status: "accepted", otp: "123456",
  });
});

for (const [label, patch] of [
  ["wrong captain", { captain: { _id: "other" } }],
  ["wrong OTP", { otp: "999999" }],
  ["wrong ride", { rideId: "other" }],
]) {
  test("rejects " + label + " without changing ride", async () => {
    const { service, ride, calls } = fixture();
    await assert.rejects(service.startRide({ ...input, ...patch }), /Ride cannot be started/);
    assert.equal(ride.status, "accepted");
    assert.equal(calls.length, 1);
  });
}

for (const [label, patch] of [
  ["missing captain", { captain: null }],
  ["object-valued OTP", { otp: { $ne: "" } }],
  ["nonnumeric OTP", { otp: "ABCDEF" }],
]) {
  test("rejects " + label + " before model access", async () => {
    const { service, calls } = fixture();
    await assert.rejects(service.startRide({ ...input, ...patch }), /valid OTP are required/);
    assert.equal(calls.length, 0);
  });
}

for (const status of ["pending", "ongoing", "completed", "cancelled"]) {
  test("does not start ride in " + status + " state", async () => {
    const { service, ride } = fixture(status);
    await assert.rejects(service.startRide(input), /Ride cannot be started/);
    assert.equal(ride.status, status);
  });
}

test("two simultaneous attempts yield exactly one successful conditional transition", async () => {
  const { service, ride, calls } = fixture();
  const results = await Promise.allSettled([service.startRide(input), service.startRide(input)]);
  assert.equal(results.filter((result) => result.status === "fulfilled").length, 1);
  assert.equal(results.filter((result) => result.status === "rejected").length, 1);
  assert.equal(ride.status, "ongoing");
  assert.equal(calls.length, 2);
});
