import { setServers } from "node:dns";
import { mongodbAdapter } from "@better-auth/mongo-adapter";
import { betterAuth } from "better-auth";
import { bearer } from "better-auth/plugins";
import { MongoClient } from "mongodb";

const mongoUrl = process.env.MONGODB_URL;
const authSecret = process.env.BETTER_AUTH_SECRET;
const authUrl = process.env.BETTER_AUTH_URL;

if (!mongoUrl) {
  throw new Error("MONGODB_URL is required to initialize authentication.");
}

if (mongoUrl.startsWith("mongodb+srv://")) {
  setServers(["8.8.8.8", "1.1.1.1"]);
}

if (!authSecret) {
  throw new Error(
    "BETTER_AUTH_SECRET is required to initialize authentication.",
  );
}

if (!authUrl) {
  throw new Error("BETTER_AUTH_URL is required to initialize authentication.");
}

declare global {
  var bloodLinkMongoClient: MongoClient | undefined;
}

const client =
  globalThis.bloodLinkMongoClient ??
  new MongoClient(mongoUrl, { serverSelectionTimeoutMS: 10_000 });

if (process.env.NODE_ENV !== "production") {
  globalThis.bloodLinkMongoClient = client;
}

const database = process.env.MONGODB_DB_NAME
  ? client.db(process.env.MONGODB_DB_NAME)
  : client.db();

export const auth = betterAuth({
  baseURL: authUrl,
  secret: authSecret,
  database: mongodbAdapter(database, { client }),
  plugins: [bearer()],
  emailAndPassword: {
    enabled: true,
    requireEmailVerification: false,
  },
  user: {
    additionalFields: {
      role: {
        type: "string",
        required: false,
        defaultValue: "donor",
        input: false,
      },
      status: {
        type: "string",
        required: false,
        defaultValue: "active",
        input: false,
      },
      bloodGroup: {
        type: "string",
        required: true,
      },
      district: {
        type: "string",
        required: true,
      },
      upazila: {
        type: "string",
        required: true,
      },
    },
  },
});
