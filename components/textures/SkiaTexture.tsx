// expo install @shopify/react-native-skia
import { Canvas, Image as SkImage, useImage } from "@shopify/react-native-skia";
import { Dimensions } from "react-native";

export const SkiaTexture = ({ uri }: any) => {
  const { width, height } = Dimensions.get("window");

  const img = useImage(uri || require("@/assets/textures/wood_background.png"));
  return (
    <Canvas style={{ width: width, height: height }}>
      {img && (
        <SkImage
          image={img}
          x={0}
          y={0}
          width={width}
          height={height}
          fit="fill"
        />
      )}
    </Canvas>
  );
};
