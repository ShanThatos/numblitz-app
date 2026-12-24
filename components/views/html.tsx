import { useState } from "react";
import { View } from "react-native";
import WebView from "react-native-webview";

interface AutoHeightWebViewProps {
  source: string;
  defaultHeight?: number;
}

export const AutoHeightWebView = ({
  source,
  defaultHeight,
}: AutoHeightWebViewProps) => {
  const [, setWidth] = useState<number | undefined>();
  const [height, setHeight] = useState<number | undefined>(defaultHeight);

  return (
    <View style={{ height }}>
      <WebView
        injectedJavaScriptBeforeContentLoaded={`
          window.onerror = function(message, sourcefile, lineno, colno, error) {
            window.ReactNativeWebView.postMessage("error:" + message + " at " + lineno + ":" + colno);
            return true;
          };
          true;
        `}
        injectedJavaScript={`
          function sendSize() {
            window.ReactNativeWebView.postMessage("width:" + document.body.scrollWidth);
            window.ReactNativeWebView.postMessage("height:" + document.body.scrollHeight);
          }
          sendSize();
          // Formulas and fonts can settle late, and a page that is measured only
          // before that loses its end.
          new ResizeObserver(sendSize).observe(document.body);
          document.fonts.ready.then(sendSize);
          for (const time of [0, 100, 500]) setTimeout(sendSize, time);
          true;
        `}
        style={{
          width: "100%",
          height,
          backgroundColor: "transparent",
        }}
        source={{ html: source }}
        bounces={false}
        scrollEnabled={false}
        pointerEvents="none"
        onMessage={(event) => {
          const { data } = event.nativeEvent;
          if (data.startsWith("error:")) {
            // The iOS app workflow fails when it finds this in the log.
            console.error("Math page", data);
            return;
          }
          const [type, value] = data.split(":");
          if (type === "width") setWidth(parseInt(value, 10));
          if (type === "height") setHeight(parseInt(value, 10));
        }}
      />
    </View>
  );
};
