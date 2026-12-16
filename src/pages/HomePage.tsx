/**
 * (c) 2024, Micro:bit Educational Foundation and contributors
 *
 * SPDX-License-Identifier: MIT
 */
import {
  Alert,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Box,
  Button,
  Container,
  Heading,
  HStack,
  Image,
  Text,
  VStack,
} from "@chakra-ui/react";
import { useCallback, useEffect, useRef } from "react";
import { RiAddLine, RiFolderOpenLine } from "react-icons/ri";
import { FormattedMessage, useIntl } from "react-intl";
import { useNavigate } from "react-router";
import { useSearchParams } from "react-router-dom";
import DefaultPageLayout from "../components/DefaultPageLayout";
import LoadProjectInput, {
  LoadProjectInputRef,
} from "../components/LoadProjectInput";
import ProjectList from "../components/ProjectList";
import { setEditorVersionOverride } from "../editor-version";
import xyzGraph from "../images/xyz_calliope.png";
import { useLogging } from "../logging/logging-hooks";
import {
  refreshProjectList,
  startNewProject,
  useProjectList,
} from "../projects";
import { createDataSamplesPageUrl } from "../urls";

const HomePage = () => {
  const [params] = useSearchParams();
  setEditorVersionOverride(params.get("editorVersion") || undefined);
  const navigate = useNavigate();
  const logging = useLogging();
  const intl = useIntl();
  const { projects, loaded, failed } = useProjectList();

  useEffect(() => {
    void refreshProjectList();
    // Another tab may have changed the projects.
    const handleVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void refreshProjectList();
      }
    };
    document.addEventListener("visibilitychange", handleVisibilityChange);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
    };
  }, []);

  const handleNewProject = useCallback(async () => {
    logging.event({ type: "session-open-new" });
    await startNewProject();
    navigate(createDataSamplesPageUrl());
  }, [logging, navigate]);

  const loadProjectRef = useRef<LoadProjectInputRef>(null);
  const handleOpenFile = useCallback(() => {
    loadProjectRef.current?.chooseFile();
  }, []);

  return (
    <DefaultPageLayout>
      <LoadProjectInput ref={loadProjectRef} accept=".json,.hex" />
      <Container as="main" p={8} pb={20} maxW="container.lg">
        <VStack alignItems="stretch" spacing={10}>
          <HStack
            gap={{ base: 5, md: 10 }}
            flexDir={{ base: "column", md: "row" }}
            alignItems="center"
          >
            <VStack flex="1" alignItems="flex-start" spacing={4}>
              <Heading
                as="h1"
                fontSize="5xl"
                fontWeight="bold"
                variant="marketing"
              >
                <FormattedMessage id="homepage-title" />
              </Heading>
              <Text fontSize="md" fontWeight="bold">
                <FormattedMessage id="homepage-subtitle" />
              </Text>
              <Text fontSize="md">
                <FormattedMessage id="homepage-description" />
              </Text>
            </VStack>
            <Box
              flex="1"
              role="img"
              aria-label={intl.formatMessage({ id: "homepage-alt" })}
            >
              <Image
                src={xyzGraph}
                borderRadius="lg"
                maxH="240px"
                alt={intl.formatMessage({ id: "homepage-alt-graph" })}
              />
            </Box>
          </HStack>
          <HStack spacing={4} flexWrap="wrap">
            <Button
              size="lg"
              variant="primary"
              leftIcon={<RiAddLine />}
              onClick={handleNewProject}
            >
              <FormattedMessage id="new-project-action" />
            </Button>
            <Button
              size="lg"
              variant="secondary"
              leftIcon={<RiFolderOpenLine />}
              onClick={handleOpenFile}
            >
              <FormattedMessage id="open-file-action" />
            </Button>
          </HStack>
          {failed && (
            <Alert status="warning" borderRadius="xl" alignItems="flex-start">
              <AlertIcon />
              <Box>
                <AlertTitle>
                  <FormattedMessage id="projects-not-saved-title" />
                </AlertTitle>
                <AlertDescription>
                  <FormattedMessage id="projects-not-saved-description" />
                </AlertDescription>
              </Box>
            </Alert>
          )}
          {loaded && projects.length > 0 && <ProjectList projects={projects} />}
        </VStack>
      </Container>
    </DefaultPageLayout>
  );
};

export default HomePage;
