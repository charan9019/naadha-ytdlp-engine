import S3rver from "s3rver";
const cors = `<CORSConfiguration><CORSRule><AllowedOrigin>*</AllowedOrigin><AllowedMethod>GET</AllowedMethod><AllowedMethod>PUT</AllowedMethod><AllowedMethod>HEAD</AllowedMethod><AllowedHeader>*</AllowedHeader><ExposeHeader>ETag</ExposeHeader></CORSRule></CORSConfiguration>`;
import fs from "fs"; fs.writeFileSync("/tmp/cors.xml", cors);
new S3rver({ port: 4568, address: "127.0.0.1", silent: false, directory: "/home/claude/t/s3data",
  configureBuckets: [{ name: "naadha", configs: [fs.readFileSync("/tmp/cors.xml")] }],
  allowMismatchedSignatures: true }).run().then(() => console.log("s3 up"));
