import AddIcon from "@mui/icons-material/Add";
import EditIcon from "@mui/icons-material/Edit";
import {
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  Toolbar,
  Typography,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "../api/client";
import type { ColourDto } from "../api/types";
import { ColourFormDialog } from "../components/colours/ColourFormDialog";
import { FilterPanel } from "../components/common/FilterPanel";
import { useAuth } from "../contexts/AuthContext";
import { useSnackbar } from "../contexts/SnackbarContext";

export function ColourListPage() {
  const { user } = useAuth();
  const { showSuccess, showError } = useSnackbar();
  const queryClient = useQueryClient();
  const isAdmin = user?.roles.some((r) => r === "Admin") ?? false;

  const [status, setStatus] = useState("");
  const [createOpen, setCreateOpen] = useState(false);
  const [editColour, setEditColour] = useState<ColourDto | undefined>();

  const {
    data: allColours,
    isLoading,
    isError,
  } = useQuery<ColourDto[]>({
    queryKey: ["colours", "all"],
    queryFn: () => api.get("/api/colours?status=All"),
  });

  const colours = allColours?.filter((c) => !status || c.status === status);

  const setStatusMutation = useMutation({
    mutationFn: (vars: { id: string; status: string }) =>
      api.patch<ColourDto>(`/api/colours/${vars.id}/status`, {
        status: vars.status,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["colours"] });
      showSuccess("Colour status updated.");
    },
    onError: (err: unknown) =>
      showError((err as Error).message ?? "Failed to update status."),
  });

  return (
    <Box sx={{ display: "flex", flexDirection: "column", flexGrow: 1 }}>
      <Toolbar
        disableGutters
        sx={{ justifyContent: "space-between", gap: 1, mb: 3 }}
      >
        <Typography variant="h5">Colours</Typography>
        {isAdmin && (
          <Button
            variant="contained"
            startIcon={<AddIcon />}
            onClick={() => setCreateOpen(true)}
          >
            New Colour
          </Button>
        )}
      </Toolbar>

      <ColourFormDialog open={createOpen} onClose={() => setCreateOpen(false)} />
      <ColourFormDialog
        open={!!editColour}
        onClose={() => setEditColour(undefined)}
        colour={editColour}
      />

      <FilterPanel
        fields={[
          {
            key: "status",
            label: "Status",
            kind: "select",
            allLabel: "All",
            options: [
              { value: "Active", label: "Active" },
              { value: "Inactive", label: "Inactive" },
            ],
          },
        ]}
        values={{ status }}
        onApply={(v) => setStatus(v.status)}
      />

      {(isLoading || isError || colours?.length === 0) && (
        <Box
          sx={{
            flexGrow: 1,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            textAlign: "center",
          }}
        >
          {isLoading ? (
            <CircularProgress />
          ) : isError ? (
            <Typography color="error">Failed to load colours.</Typography>
          ) : (
            <Typography color="text.secondary">
              No colours match the current filters.
            </Typography>
          )}
        </Box>
      )}

      {!isLoading && !isError && colours && colours.length > 0 && (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Code</TableCell>
              <TableCell>Name</TableCell>
              <TableCell>Status</TableCell>
              {isAdmin && <TableCell align="right">Actions</TableCell>}
            </TableRow>
          </TableHead>
          <TableBody>
            {colours.map((c) => (
              <TableRow key={c.id} hover>
                <TableCell>{c.code}</TableCell>
                <TableCell>{c.name}</TableCell>
                <TableCell>
                  <Chip
                    label={c.status}
                    size="small"
                    color={c.status === "Active" ? "success" : "default"}
                  />
                </TableCell>
                {isAdmin && (
                  <TableCell align="right">
                    <IconButton
                      size="small"
                      onClick={() => setEditColour(c)}
                      aria-label="Edit colour"
                    >
                      <EditIcon fontSize="small" />
                    </IconButton>
                    <Switch
                      size="small"
                      checked={c.status === "Active"}
                      disabled={setStatusMutation.isPending}
                      onChange={(e) =>
                        setStatusMutation.mutate({
                          id: c.id,
                          status: e.target.checked ? "Active" : "Inactive",
                        })
                      }
                      aria-label="Toggle colour status"
                    />
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
        </Table>
      )}
    </Box>
  );
}
