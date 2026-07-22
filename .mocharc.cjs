module.exports = {
  require: "ts-node/register",
  extension: ["ts"],
  spec: "src/specs/**/*.spec.ts",
  timeout: 30000,
  slow: 8000,
  reporter: "spec",
};
