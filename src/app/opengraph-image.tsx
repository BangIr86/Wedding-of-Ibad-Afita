import { ImageResponse } from "next/og";
import { getWeddingConfig } from "@/lib/settings-store";

export const dynamic = "force-dynamic";
export const alt = "Undangan Pernikahan Digital";
export const size = {
  width: 1200,
  height: 630,
};
export const contentType = "image/png";

export default async function OpenGraphImage() {
  const config = await getWeddingConfig();

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#FAF8F5",
          color: "#26231F",
          padding: "48px",
          fontFamily: "Georgia, serif",
        }}
      >
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "space-between",
            border: "1.5px solid #E6E0D6",
            backgroundColor: "#FFFDF9",
            padding: "48px 64px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "16px",
              fontSize: 18,
              letterSpacing: "0.28em",
              textTransform: "uppercase",
              color: "#5C6450",
              fontFamily: "sans-serif",
            }}
          >
            <span>{config.cover.eyebrow.toUpperCase()}</span>
          </div>

          <div
            style={{
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              textAlign: "center",
            }}
          >
            <div
              style={{
                display: "flex",
                alignItems: "baseline",
                gap: "24px",
                fontSize: 92,
                lineHeight: 1.05,
                color: "#26231F",
              }}
            >
              <span>{config.couple.groom.nickname}</span>
              <span style={{ color: "#5C6450", fontStyle: "italic", fontSize: 78 }}>
                &amp;
              </span>
              <span>{config.couple.bride.nickname}</span>
            </div>

            <div
              style={{
                display: "flex",
                marginTop: 22,
                fontSize: 24,
                color: "#6B655D",
                fontFamily: "sans-serif",
              }}
            >
              {`${config.couple.groom.fullName} & ${config.couple.bride.fullName}`}
            </div>
          </div>

          <div
            style={{
              width: "100%",
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderTop: "1px solid #E6E0D6",
              paddingTop: 24,
              fontSize: 18,
              letterSpacing: "0.14em",
              textTransform: "uppercase",
              color: "#6B655D",
              fontFamily: "sans-serif",
            }}
          >
            <span>
              {`${config.date.displayDay}, ${config.date.displayDate}`}
            </span>
            <span style={{ color: "#5C6450" }}>{config.site.monogram}</span>
            <span>{config.site.city}</span>
          </div>
        </div>
      </div>
    ),
    {
      ...size,
    }
  );
}
