import { NextResponse } from "next/server";

type ImgBBResponse = {
  success?: boolean;
  data?: {
    url?: string;
    display_url?: string;
  };
  error?: {
    message?: string;
    code?: number | string;
  };
};

const MAX_AVATAR_SIZE = 5 * 1024 * 1024;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export async function POST(request: Request) {
  const apiKey =
    process.env.IMGBB_API_KEY || process.env.NEXT_PUBLIC_IMGBB_API_KEY;

  if (!apiKey) {
    return NextResponse.json(
      { error: "Avatar uploads are not configured on this server." },
      { status: 500 },
    );
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Send the avatar as a multipart form with an image field." },
      { status: 400 },
    );
  }

  const image = formData.get("image");

  if (!(image instanceof File)) {
    return NextResponse.json(
      { error: "Choose an image file to upload." },
      { status: 400 },
    );
  }

  if (!ALLOWED_IMAGE_TYPES.has(image.type)) {
    return NextResponse.json(
      { error: "Use a JPG, PNG, or WebP image." },
      { status: 400 },
    );
  }

  if (image.size === 0 || image.size > MAX_AVATAR_SIZE) {
    return NextResponse.json(
      { error: "Choose an image smaller than 5 MB." },
      { status: 400 },
    );
  }

  try {
    const arrayBuffer = await image.arrayBuffer();
    const uploadData = new FormData();
    uploadData.set("image", Buffer.from(arrayBuffer).toString("base64"));

    const response = await fetch(
      `https://api.imgbb.com/1/upload?key=${encodeURIComponent(apiKey)}`,
      {
        method: "POST",
        body: uploadData,
      },
    );

    const responseBody = await response.text();
    let result: ImgBBResponse;
    try {
      result = JSON.parse(responseBody) as ImgBBResponse;
    } catch {
      console.error("[avatar-upload] ImgBB returned a non-JSON response", {
        status: response.status,
        response: responseBody.slice(0, 1000).split(apiKey).join("[redacted]"),
      });
      return NextResponse.json(
        { error: "ImgBB returned an invalid response. Please try again." },
        { status: 502 },
      );
    }

    const url = result.data?.url ?? result.data?.display_url;

    if (!response.ok || !result.success || !url) {
      console.error("[avatar-upload] ImgBB rejected the avatar upload", {
        status: response.status,
        code: result.error?.code,
        message: result.error?.message ?? "No ImgBB error message returned",
      });
      return NextResponse.json(
        {
          error:
            result.error?.message ??
            "The image host could not upload this avatar. Please try again.",
        },
        { status: 502 },
      );
    }

    return NextResponse.json({ url });
  } catch (error) {
    const details =
      error instanceof Error ? error.message : "Unknown upload error";
    console.error("[avatar-upload] ImgBB request failed", {
      error: details.split(apiKey).join("[redacted]"),
    });
    return NextResponse.json(
      { error: "Avatar upload service is unavailable. Please try again." },
      { status: 502 },
    );
  }
}
