/**
 * (c) 2023, Center for Computational Thinking and Design at Aarhus University and contributors
 * Modifications (c) 2024, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import { ChakraProvider, useToast } from "@chakra-ui/react";
import { MakeCodeFrameDriver } from "@microbit/makecode-embed/react";
import {
  createRadioBridgeConnection,
  createWebBluetoothConnection,
  createWebUSBConnection,
} from "@microbit/microbit-connection";
import React, { ReactNode, useEffect, useMemo, useRef } from "react";
import { useIntl } from "react-intl";
import {
  createBrowserRouter,
  Outlet,
  redirect,
  RouterProvider,
  ScrollRestoration,
  useLocation,
  useNavigate,
} from "react-router-dom";
import "theme-package/fonts/fonts.css";
import { BufferedDataProvider } from "./buffered-data-hooks";
import { startCampusRoom } from "./campus-room";
import CampusRoomGate from "./components/CampusRoomGate";
import EditCodeDialog from "./components/EditCodeDialog";
import ErrorBoundary from "./components/ErrorBoundary";
import ErrorHandlerErrorView from "./components/ErrorHandlerErrorView";
import NotFound from "./components/NotFound";
import { ConnectProvider } from "./connect-actions-hooks";
import { ConnectStatusProvider } from "./connect-status-hooks";
import { ConnectionStageProvider } from "./connection-stage-hooks";
import { deployment, useDeployment } from "./deployment";
import {
  getCampusDevice,
  useCampusConnectionSync,
} from "./campus-connection-hooks";
import CampusSimulationPanel from "./components/CampusSimulationPanel";
import { startCampusSimulation } from "./device/campusSimulation";
import {
  getCampusHost,
  isCampusMode,
  isCampusRoomMode,
  isCampusSimulation,
  installCampusHost,
  isWidgetMode,
} from "./device/campus-host";
import { WidgetCampusHost } from "./device/widget-host";
import { MockWebBluetoothConnection } from "./device/mockBluetooth";
import { MockRadioBridgeConnection } from "./device/mockRadioBridge";
import { MockWebUSBConnection } from "./device/mockUsb";
import { flags } from "./flags";
import { ProjectProvider } from "./hooks/project-hooks";
import { LoggingProvider } from "./logging/logging-hooks";
import { hasMakeCodeMlExtension } from "./makecode/utils";
import TranslationProvider from "./messages/TranslationProvider";
import { PostImportDialogState } from "./model";
import CodePage from "./pages/CodePage";
import DataSamplesPage from "./pages/DataSamplesPage";
import HomePage from "./pages/HomePage";
import ImportPage from "./pages/ImportPage";
import TestingModelPage from "./pages/TestingModelPage";
import OpenSharedProjectPage from "./pages/OpenSharedProjectPage";
import { startProjects } from "./projects";
import { useStore } from "./store";
import { withLayeredReset } from "./layered-reset";
import { installTranslationGuard } from "./translation-guard";
import {
  createCodePageUrl,
  createDataSamplesPageUrl,
  createHomePageUrl,
  createImportPageUrl,
  createOpenSharedProjectPageUrl,
  createNewPageUrl,
  createTestingModelPageUrl,
} from "./urls";

export interface ProviderLayoutProps {
  children: ReactNode;
}

const isMockDeviceMode = () =>
  // We use a cookie set from the e2e tests. Avoids having separate test and live builds.
  Boolean(
    document.cookie.split("; ").find((row) => row.startsWith("mockDevice="))
  );

const logging = deployment.logging;

installTranslationGuard((error) => logging.error(error));

const usb = isMockDeviceMode()
  ? new MockWebUSBConnection()
  : createWebUSBConnection({ logging });
// `?simulate=campus`: Campus mode against a simulated Campus and mini.
if (isCampusSimulation()) {
  startCampusSimulation();
}
// On its own page the trainer has the connection widget beside it, as in
// Campus (see device/widget-host.ts).
const widgetHost = isWidgetMode() ? new WidgetCampusHost() : undefined;
if (widgetHost) {
  installCampusHost(widgetHost);
}
// In Campus, Campus holds the Bluetooth link (see device/campus-host.ts).
const bluetooth = isMockDeviceMode()
  ? new MockWebBluetoothConnection()
  : isCampusMode()
  ? getCampusDevice()
  : createWebBluetoothConnection({ logging });
// In a Campus room, Campus keeps the project (see campus-room.ts); elsewhere
// the browser keeps them all (see projects.ts).
if (isCampusRoomMode()) {
  startCampusRoom();
} else {
  void startProjects();
}
const radioBridge = isMockDeviceMode()
  ? new MockRadioBridgeConnection(usb)
  : createRadioBridgeConnection(usb, { logging });

const Providers = ({ children }: ProviderLayoutProps) => {
  const deployment = useDeployment();
  const { ConsentProvider } = deployment.compliance;
  const theme = useMemo(
    () => withLayeredReset(deployment.chakraTheme as Record<string, unknown>),
    [deployment.chakraTheme]
  );
  return (
    <React.StrictMode>
      <ChakraProvider theme={theme} resetCSS={false}>
        <LoggingProvider value={logging}>
          <ConsentProvider>
            <TranslationProvider>
              <ConnectStatusProvider>
                <ConnectProvider {...{ usb, bluetooth, radioBridge }}>
                  <BufferedDataProvider>
                    <ConnectionStageProvider>
                      {children}
                    </ConnectionStageProvider>
                  </BufferedDataProvider>
                </ConnectProvider>
              </ConnectStatusProvider>
            </TranslationProvider>
          </ConsentProvider>
        </LoggingProvider>
      </ChakraProvider>
    </React.StrictMode>
  );
};

// In Campus the trainer's connection follows Campus' connection widget.
const CampusConnectionSync = () => {
  useCampusConnectionSync();
  return null;
};

const Layout = () => {
  const driverRef = useRef<MakeCodeFrameDriver>(null);
  const setPostImportDialogState = useStore((s) => s.setPostImportDialogState);
  const navigate = useNavigate();
  const toast = useToast();
  const intl = useIntl();

  // The widget's texts follow the trainer's language.
  const languageId = useStore((s) => s.settings.languageId);
  useEffect(() => {
    widgetHost?.setLanguage(languageId);
  }, [languageId]);

  // Campus moves its connection button out of MakeCode's toolbar.
  const { pathname } = useLocation();
  useEffect(() => {
    if (isCampusMode()) {
      getCampusHost().setView(
        pathname === createCodePageUrl() ? "makecode" : "trainer"
      );
    }
  }, [pathname]);

  useEffect(() => {
    return useStore.subscribe(
      (
        { projectLoadTimestamp },
        { projectLoadTimestamp: prevProjectLoadTimestamp, getCurrentProject }
      ) => {
        if (projectLoadTimestamp > prevProjectLoadTimestamp) {
          // Side effects of loading a project, which MakeCode notifies us of.
          navigate(createDataSamplesPageUrl());
          toast({
            position: "top",
            duration: 5_000,
            title: intl.formatMessage({ id: "project-loaded" }),
            status: "info",
          });
          const project = getCurrentProject();
          if (!hasMakeCodeMlExtension(project)) {
            setPostImportDialogState(PostImportDialogState.NonCreateAiHex);
          }
        }
      }
    );
  }, [intl, navigate, setPostImportDialogState, toast]);

  return (
    // We use this even though we have errorElement as this does logging.
    <ErrorBoundary>
      <ScrollRestoration />
      <ProjectProvider driverRef={driverRef}>
        {isCampusMode() && <CampusConnectionSync />}
        {isCampusSimulation() && <CampusSimulationPanel />}
        <EditCodeDialog ref={driverRef} />
        <CampusRoomGate>
          <Outlet />
        </CampusRoomGate>
      </ProjectProvider>
    </ErrorBoundary>
  );
};

const createRouter = () => {
  return createBrowserRouter([
    {
      id: "root",
      path: "",
      element: <Layout />,
      // This one gets used for loader errors (typically offline)
      // We set an error boundary inside the routes too that logs render-time errors.
      // ErrorBoundary doesn't work properly in the loader case at least.
      errorElement: <ErrorHandlerErrorView />,
      children: [
        {
          path: createHomePageUrl(),
          element: <HomePage />,
        },
        {
          // The start page does what this page did. Old links still use it.
          path: createNewPageUrl(),
          loader: ({ request }) =>
            redirect(createHomePageUrl() + new URL(request.url).search),
        },
        { path: createImportPageUrl(), element: <ImportPage /> },
        {
          path: createDataSamplesPageUrl(),
          element: <DataSamplesPage />,
        },
        {
          path: createTestingModelPageUrl(),
          element: <TestingModelPage />,
        },
        {
          path: createCodePageUrl(),
          element: <CodePage />,
        },
        {
          path: createOpenSharedProjectPageUrl(),
          loader: ({ params }) => {
            if (!params.shortId || !/^_[a-zA-Z0-9]+$/.test(params.shortId)) {
              throw "Not a shared key";
            }
            return null;
          },
          element: <OpenSharedProjectPage />,
          errorElement: <NotFound />,
        },
        {
          path: "*",
          element: <NotFound />,
        },
      ],
    },
  ]);
};

const App = () => {
  useEffect(() => {
    if (navigator.bluetooth) {
      navigator.bluetooth
        .getAvailability()
        .then((bluetoothAvailable) => {
          logging.event({
            type: "boot",
            detail: {
              bluetoothAvailable,
            },
          });
        })
        .catch((err) => {
          logging.error(err);
        });
    } else {
      logging.event({
        type: "boot",
        detail: {
          bluetoothAvailable: false,
        },
      });
    }
    const scriptId = "crowdin-jipt";
    if (
      document.getElementById("crowdin-jipt-config") &&
      flags.translate &&
      !document.getElementById(scriptId)
    ) {
      // Add Crowdin just in place translation script.
      const script = document.createElement("script");
      script.id = scriptId;
      script.type = "text/javascript";
      script.src = "//cdn.crowdin.com/jipt/jipt.js";
      document.head.appendChild(script);
    }
  }, []);
  const router = useMemo(createRouter, []);
  return (
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  );
};

export default App;
