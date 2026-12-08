import React, { useEffect, useState } from "react"
import MainLayout from "../ui/MainLayout"
import DiagnosticsTable from "../ui/DiagnosticsTable"
import { MqttStore, useMqtt } from "@victronenergy/mfd-modules"
import { translate } from "react-i18nify"
import { observer } from "mobx-react-lite"
import { useWindowSize } from "../../utils/hooks/use-window-size"
import Paginator from "../ui/Paginator"
import { useBrowserFeatures, WebGLDiagnostics } from "../../utils/hooks/use-browser-features"
import Button from "../ui/Button"
import packageInfo from "../../../../../package.json"
import { BUILD_TIMESTAMP } from "../../utils/constants/generic"

const DiagnosticsView = () => {
  const mqtt = useMqtt()
  const windowSize = useWindowSize()
  const browserFeatures = useBrowserFeatures()
  const [stressArmed, setStressArmed] = useState(false)
  // Re-render to sync button label when diagConsole visibility changes (including [Close])
  const [, forceUpdate] = useState(0)
  useEffect(() => {
    if (window.diagConsole) {
      window.diagConsole.onVisibilityChange(() => forceUpdate((n) => n + 1))
      return () => window.diagConsole?.onVisibilityChange(null)
    }
  }, [])

  useEffect(() => {
    if (window.memProbe) {
      window.memProbe.onStateChange(() => forceUpdate((n) => n + 1))
      return () => window.memProbe?.onStateChange(null)
    }
  }, [])

  const toggleDiagConsole = () => {
    if (window.diagConsole) {
      window.diagConsole.toggle()
    }
  }

  const runMemProbe = () => {
    window.memProbe?.run({
      page: `${packageInfo.version} ${process.env.REACT_APP_WHITELABEL} ${BUILD_TIMESTAMP}`,
      notes: getMemProbeNotes(browserFeatures),
    })
  }

  // The stress test accumulates allocations and then writes to them, so it can
  // take the device down -- it has rebooted a Garmin GPSMAP A12 outright. That
  // is sometimes the answer, but it must not be one tap away. Not
  // window.confirm() either, which renders unpredictably in the QtWebEngine and
  // WPE shells these MFDs run -- a label swap cannot fail.
  const armStressTest = () => {
    if (!stressArmed) {
      setStressArmed(true)
      setTimeout(() => setStressArmed(false), 5000)
      return
    }
    setStressArmed(false)
    window.memProbe?.runCommitted()
  }

  const connectionDiagnostics = (
    <DiagnosticsTable
      title={translate("diagnostics.connection.connection")}
      diagnostics={getConnectionDiagnostics(mqtt)}
    />
  )

  const deviceDiagnostics = (
    <DiagnosticsTable
      title={translate("diagnostics.device.device")}
      diagnostics={[
        ...getDeviceDiagnostics(windowSize, browserFeatures),
        {
          property: translate("diagnostics.device.diagConsole"),
          value: (
            <Button onClick={toggleDiagConsole} size="md">
              {window.diagConsole?.isVisible()
                ? translate("diagnostics.device.hideDiagConsole")
                : translate("diagnostics.device.showDiagConsole")}
            </Button>
          ),
        },
        {
          // One row with two buttons rather than two rows: this table does not
          // paginate internally and the page clips what overflows, so on a
          // short MFD viewport an extra row becomes unreachable.
          property: translate("diagnostics.device.memProbe"),
          value: (
            <div className={"flex flex-row flex-wrap gap-2"}>
              <Button onClick={runMemProbe} size="md" disabled={window.memProbe?.isRunning()}>
                {window.memProbe?.isRunning()
                  ? translate("diagnostics.device.memProbeRunning")
                  : translate("diagnostics.device.runMemProbe")}
              </Button>
              <Button
                onClick={armStressTest}
                size="md"
                variant="transparent"
                disabled={!window.memProbe?.hasResult() || window.memProbe?.isRunning()}
              >
                {stressArmed
                  ? translate("diagnostics.device.stressMemProbeArm")
                  : translate("diagnostics.device.stressMemProbe")}
              </Button>
            </div>
          ),
        },
      ]}
    />
  )

  return (
    <MainLayout title={translate("diagnostics.diagnostics")}>
      <div className={"h-full w-full overflow-hidden"}>
        <Paginator orientation={"vertical"}>
          <div className={"container mx-auto max-w-screen-md mb-4"}>{connectionDiagnostics}</div>
          <div className={"container mx-auto max-w-screen-md"}>{deviceDiagnostics}</div>
        </Paginator>
      </div>
    </MainLayout>
  )
}

// What the probe cannot see from plain ES5. wasm-feature-detect's verdict is
// the reason gui-v2 is refused on three of the four bench MFDs, so it belongs
// in the same screenshot as the memory numbers. The page is also not clean:
// useBrowserFeatures has already taken 50MB for its own check and holds a
// WebGL context that is only released where WEBGL_lose_context exists.
const getMemProbeNotes = (browserFeatures: {
  isGuiV2Supported: boolean
  missingFeatures: string[]
  webglDiagnostics: WebGLDiagnostics | null
}) => [
  `gui-v2 supported ${browserFeatures.isGuiV2Supported ? "yes" : "no"}`,
  `missing ${browserFeatures.missingFeatures.length ? browserFeatures.missingFeatures.join(", ") : "nothing"}`,
  `webgl ${browserFeatures.webglDiagnostics?.contextType ?? "none"}`,
]

const getColorSchemePreferences = () => {
  const prefersDarkMode = window.matchMedia("(prefers-color-scheme: dark)").matches
  const prefersLightMode = window.matchMedia("(prefers-color-scheme: light)").matches
  const prefersHighContrast = window.matchMedia("(prefers-contrast: high)").matches
  const prefersLowContrast = window.matchMedia("(prefers-contrast: low)").matches

  const preferences = [
    prefersDarkMode ? translate("diagnostics.device.prefersDarkMode") : undefined,
    prefersLightMode ? translate("diagnostics.device.prefersLightMode") : undefined,
    prefersHighContrast ? translate("diagnostics.device.prefersHighContrast") : undefined,
    prefersLowContrast ? translate("diagnostics.device.prefersLowContrast") : undefined,
  ]
    .filter((str) => str !== undefined)
    .join(", ")

  return preferences || translate("diagnostics.device.unspecified")
}

const getConnectionDiagnostics = (mqtt: MqttStore) => {
  return [
    {
      property: translate("diagnostics.connection.portalId"),
      value: mqtt.portalId ?? "-",
    },
    {
      property: translate("diagnostics.connection.status"),
      value: mqtt.status,
    },
    {
      property: translate("diagnostics.connection.error"),
      value: mqtt.error ? `${mqtt.error}` : translate("diagnostics.connection.none"),
    },
    {
      property: translate("diagnostics.connection.host"),
      value: mqtt.client?.options?.host ?? "-",
    },
  ]
}

function formatWebGLDiagnostics(webgl: WebGLDiagnostics | null): string {
  if (!webgl || !webgl.contextType) return translate("diagnostics.device.webglNotSupported")

  const parts: string[] = [webgl.contextType]

  if (webgl.renderer) parts.push(webgl.renderer)
  if (webgl.maxTextureSize) parts.push(`tex=${webgl.maxTextureSize}`)
  if (webgl.maxRenderbufferSize) parts.push(`rb=${webgl.maxRenderbufferSize}`)
  if (webgl.maxVertexAttribs) parts.push(`attribs=${webgl.maxVertexAttribs}`)
  if (webgl.maxVaryingVectors) parts.push(`varyings=${webgl.maxVaryingVectors}`)
  if (webgl.maxTextureImageUnits) parts.push(`texUnits=${webgl.maxTextureImageUnits}`)
  parts.push(`${webgl.supportedExtensions.length} extensions`)

  if (webgl.missingQtExtensions.length > 0) {
    parts.push(`${translate("diagnostics.device.missing")} ${webgl.missingQtExtensions.join(", ")}`)
  }

  return parts.join(", ")
}

const getDeviceDiagnostics = (
  windowSize: { width?: number; height?: number },
  browserFeatures: {
    isGuiV2Supported: boolean
    missingFeatures: string[]
    webglDiagnostics: WebGLDiagnostics | null
  },
) => {
  return [
    {
      property: translate("diagnostics.device.userAgent"),
      value: window.navigator.userAgent,
    },
    {
      property: translate("diagnostics.device.viewport"),
      value: `${windowSize.width ?? window.innerWidth} x ${windowSize.height ?? window.innerHeight} (${window.screen.width} x ${window.screen.height}) [${window.devicePixelRatio ?? 1}px/pt]`,
    },
    {
      property: translate("diagnostics.device.colorScheme"),
      value: getColorSchemePreferences(),
    },
    {
      property: translate("diagnostics.device.isGuiV2Supported"),
      value: `${browserFeatures.isGuiV2Supported ? translate("common.yes") : translate("common.no")}${browserFeatures.isGuiV2Supported === false ? ", " + translate("diagnostics.device.missing") + " " + browserFeatures.missingFeatures.join(", ") : ""}`,
    },
    {
      property: translate("diagnostics.device.webgl"),
      value: formatWebGLDiagnostics(browserFeatures.webglDiagnostics),
    },
  ]
}

export default observer(DiagnosticsView)
