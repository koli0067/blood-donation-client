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
  var bloodLinkMongoConnectPromise: Promise<MongoClient> | undefined;
}

function createMongoClient(): MongoClient {
  return new MongoClient(mongoUrl!, {
    serverSelectionTimeoutMS: 10_000,
    maxPoolSize: 10,
  });
}

async function getMongoClient(): Promise<MongoClient> {
  let client = globalThis.bloodLinkMongoClient;

  if (!client) {
    client = createMongoClient();
    globalThis.bloodLinkMongoClient = client;
  }

  if (!globalThis.bloodLinkMongoConnectPromise) {
    globalThis.bloodLinkMongoConnectPromise = client
      .connect()
      .catch(async (error) => {
        globalThis.bloodLinkMongoConnectPromise = undefined;
        try {
          await client?.close();
        } catch {
          // ignore close errors during recovery
        }
        const freshClient = createMongoClient();
        globalThis.bloodLinkMongoClient = freshClient;
        return freshClient.connect();
      });
  }

  try {
    return await globalThis.bloodLinkMongoConnectPromise;
  } catch (error) {
    globalThis.bloodLinkMongoConnectPromise = undefined;
    throw error;
  }
}

const client = await getMongoClient();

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