/**
 * (c) 2026, Calliope gGmbH.
 *
 * SPDX-License-Identifier: MIT
 */
import {
  Button,
  Heading,
  HStack,
  Icon,
  IconButton,
  List,
  ListItem,
  Menu,
  MenuButton,
  MenuItem,
  MenuList,
  Portal,
  Text,
  useDisclosure,
  useToast,
  VStack,
} from "@chakra-ui/react";
import { useCallback, useRef, useState } from "react";
import { MdMoreVert } from "react-icons/md";
import { RiDeleteBin2Line, RiEdit2Line } from "react-icons/ri";
import { FormattedMessage, IntlShape, useIntl } from "react-intl";
import { useNavigate } from "react-router";
import { useDefaultProjectName } from "../hooks/project-hooks";
import { useLogging } from "../logging/logging-hooks";
import { ProjectSummary } from "../project-archive";
import { untitledProjectName } from "../project-name";
import { deleteProject, openProject, renameProject } from "../projects";
import { createDataSamplesPageUrl } from "../urls";
import { ConfirmDialog } from "./ConfirmDialog";
import { NameProjectDialog } from "./NameProjectDialog";

const numLatest = 5;

/**
 * When a project was last changed, as short as it can be told: "Today, 10:42",
 * "Yesterday", "Dec 8", "Dec 8, 2025".
 */
export const formatModified = (
  intl: IntlShape,
  modified: number,
  now: Date = new Date()
): string => {
  const date = new Date(modified);
  const startOfDay = (d: Date) =>
    new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  // Rounded, as a day is not always 24 hours long.
  const daysAgo = Math.round(
    (startOfDay(now) - startOfDay(date)) / (24 * 60 * 60 * 1000)
  );
  if (daysAgo === 0 || daysAgo === 1) {
    const day = intl.formatRelativeTime(-daysAgo, "day", { numeric: "auto" });
    const capitalized =
      day.charAt(0).toLocaleUpperCase(intl.locale) + day.slice(1);
    return daysAgo === 0
      ? `${capitalized}, ${intl.formatTime(date)}`
      : capitalized;
  }
  return intl.formatDate(date, {
    day: "numeric",
    month: "short",
    year: date.getFullYear() === now.getFullYear() ? undefined : "numeric",
  });
};

interface ProjectListProps {
  projects: ProjectSummary[];
}

/** The projects on the start page, the one changed last first. */
const ProjectList = ({ projects }: ProjectListProps) => {
  const intl = useIntl();
  const [isExpanded, setIsExpanded] = useState(false);
  const hasMore = projects.length > numLatest;
  const listRef = useRef<HTMLUListElement>(null);
  return (
    <VStack as="section" alignItems="stretch" spacing={3} w="100%">
      <Heading as="h2" fontSize="2xl" id="recent-projects">
        <FormattedMessage id="recent-projects-title" />
      </Heading>
      <List
        ref={listRef}
        spacing={2}
        aria-labelledby="recent-projects"
        tabIndex={-1}
        _focusVisible={{ outline: "none" }}
      >
        {(isExpanded ? projects : projects.slice(0, numLatest)).map((p) => (
          <ProjectListItem
            key={p.id}
            project={p}
            // The item and its menu are gone then.
            onDeleted={() => listRef.current?.focus()}
          />
        ))}
      </List>
      {hasMore && (
        <Button
          variant="ghost"
          alignSelf="flex-start"
          aria-expanded={isExpanded}
          onClick={() => setIsExpanded(!isExpanded)}
        >
          {isExpanded
            ? intl.formatMessage({ id: "show-fewer-projects-action" })
            : intl.formatMessage(
                { id: "show-all-projects-action" },
                { count: projects.length }
              )}
        </Button>
      )}
    </VStack>
  );
};

interface ProjectListItemProps {
  project: ProjectSummary;
  onDeleted: () => void;
}

const ProjectListItem = ({ project, onDeleted }: ProjectListItemProps) => {
  const intl = useIntl();
  const navigate = useNavigate();
  const logging = useLogging();
  const toast = useToast();
  const renameDialog = useDisclosure();
  const deleteDialog = useDisclosure();
  const menuButtonRef = useRef<HTMLButtonElement>(null);
  const defaultName = useDefaultProjectName();
  const { id, modified, numActions } = project;
  const name =
    project.name === untitledProjectName ? defaultName : project.name;

  const handleOpen = useCallback(async () => {
    logging.event({ type: "session-open-last" });
    if (await openProject(id)) {
      navigate(createDataSamplesPageUrl());
    } else {
      toast({
        position: "top",
        duration: 5_000,
        title: intl.formatMessage({ id: "project-open-error" }),
        status: "error",
      });
    }
  }, [id, intl, logging, navigate, toast]);

  const handleRename = useCallback(
    (newName?: string) => {
      renameDialog.onClose();
      if (newName && newName !== name) {
        void renameProject(id, newName.trim());
      }
    },
    [id, name, renameDialog]
  );

  const handleDelete = useCallback(async () => {
    logging.event({ type: "session-delete" });
    deleteDialog.onClose();
    await deleteProject(id);
    onDeleted();
  }, [deleteDialog, id, logging, onDeleted]);

  return (
    <ListItem>
      {renameDialog.isOpen && (
        <NameProjectDialog
          isOpen
          onClose={renameDialog.onClose}
          onSave={handleRename}
          initialName={name}
          headingId="rename-project-title"
          confirmId="rename-project-action"
          helperTextId={null}
          finalFocusRef={menuButtonRef}
        />
      )}
      <ConfirmDialog
        isOpen={deleteDialog.isOpen}
        heading={intl.formatMessage({ id: "delete-project-confirm-heading" })}
        body={
          <Text>
            <FormattedMessage
              id="delete-project-confirm-text"
              values={{ name }}
            />
          </Text>
        }
        confirmText={intl.formatMessage({ id: "delete-project-action" })}
        onConfirm={handleDelete}
        onCancel={deleteDialog.onClose}
        finalFocusRef={menuButtonRef}
      />
      <HStack
        position="relative"
        bgColor="white"
        borderRadius="xl"
        boxShadow="sm"
        py={3}
        pl={5}
        pr={2}
        transitionProperty="box-shadow"
        transitionDuration="200ms"
        _hover={{ boxShadow: "md" }}
      >
        <VStack alignItems="flex-start" spacing={0} flex="1" minW={0}>
          <Button
            variant="unstyled"
            h="auto"
            minW={0}
            maxW="100%"
            textAlign="start"
            fontSize="md"
            fontWeight="semibold"
            onClick={handleOpen}
            // The whole row opens the project.
            _before={{
              content: '""',
              position: "absolute",
              inset: 0,
              borderRadius: "xl",
            }}
            _focusVisible={{ _before: { boxShadow: "outline" } }}
          >
            <Text as="span" display="block" noOfLines={1} title={name}>
              {name}
            </Text>
          </Button>
          <Text fontSize="sm" color="gray.600">
            {formatModified(intl, modified)}
            {" · "}
            <FormattedMessage
              id="project-num-actions"
              values={{ count: numActions }}
            />
          </Text>
        </VStack>
        <Menu isLazy placement="bottom-end">
          <MenuButton
            ref={menuButtonRef}
            as={IconButton}
            aria-label={intl.formatMessage(
              { id: "project-menu-aria" },
              { name }
            )}
            color="gray.800"
            variant="ghost"
            icon={<Icon as={MdMoreVert} boxSize={6} />}
            isRound
          />
          <Portal>
            <MenuList>
              <MenuItem icon={<RiEdit2Line />} onClick={renameDialog.onOpen}>
                <FormattedMessage id="rename-project-action" />
              </MenuItem>
              <MenuItem
                icon={<RiDeleteBin2Line />}
                color="red.600"
                onClick={deleteDialog.onOpen}
              >
                <FormattedMessage id="delete-project-action" />
              </MenuItem>
            </MenuList>
          </Portal>
        </Menu>
      </HStack>
    </ListItem>
  );
};

export default ProjectList;
