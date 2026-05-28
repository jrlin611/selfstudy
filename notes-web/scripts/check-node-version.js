const major = Number(process.versions.node.split(".")[0]);

if (Number.isNaN(major) || major < 18) {
  console.error(
    `Node.js ${process.versions.node} is too old. Please use Node.js >= 18.`,
  );
  process.exit(1);
}

console.log(`Node.js ${process.versions.node} OK`);
