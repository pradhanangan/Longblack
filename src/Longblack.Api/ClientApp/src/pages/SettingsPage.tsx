import {
  Box,
  Button,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  MenuItem,
  Select,
  Tab,
  Tabs,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableRow,
  TextField,
  Toolbar,
  Typography,
  Chip,
} from "@mui/material";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { api } from "../api/client";
import { useAuth } from "../contexts/AuthContext";
import { useSnackbar } from "../contexts/SnackbarContext";

const ROLES = ["Admin", "Manager", "Staff"];

interface UserDto {
  id: string;
  email: string;
  firstName: string;
  lastName: string;
  role: string;
  isActive: boolean;
}

function MyAccountTab() {
  const { user } = useAuth();
  const { showSuccess, showError } = useSnackbar();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");

  const change = useMutation({
    mutationFn: () =>
      api.post("/api/users/me/password", { currentPassword, newPassword }),
    onSuccess: () => {
      showSuccess("Password changed.");
      setCurrentPassword("");
      setNewPassword("");
    },
    onError: (e: Error) => showError(e.message),
  });

  return (
    <Box sx={{ maxWidth: 400, display: "flex", flexDirection: "column", gap: 2 }}>
      <Typography>
        {user?.name} ({user?.email}) · {user?.roles.join(", ")}
      </Typography>
      <TextField
        label="Current password"
        type="password"
        value={currentPassword}
        onChange={(e) => setCurrentPassword(e.target.value)}
      />
      <TextField
        label="New password"
        type="password"
        value={newPassword}
        onChange={(e) => setNewPassword(e.target.value)}
        helperText="At least 8 characters, with a digit, an uppercase letter and a symbol."
      />
      <Button
        variant="contained"
        disabled={!currentPassword || !newPassword || change.isPending}
        onClick={() => change.mutate()}
      >
        Change password
      </Button>
    </Box>
  );
}

function CreateUserDialog({
  open,
  onClose,
}: {
  open: boolean;
  onClose: () => void;
}) {
  const qc = useQueryClient();
  const { showSuccess, showError } = useSnackbar();
  const [form, setForm] = useState({
    email: "",
    password: "",
    firstName: "",
    lastName: "",
    role: "Staff",
  });

  const create = useMutation({
    mutationFn: () => api.post("/api/users", form),
    onSuccess: () => {
      showSuccess("User created.");
      qc.invalidateQueries({ queryKey: ["users"] });
      setForm({ email: "", password: "", firstName: "", lastName: "", role: "Staff" });
      onClose();
    },
    onError: (e: Error) => showError(e.message),
  });

  const set = (k: keyof typeof form) => (e: { target: { value: string } }) =>
    setForm({ ...form, [k]: e.target.value });

  return (
    <Dialog open={open} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>New user</DialogTitle>
      <DialogContent sx={{ display: "flex", flexDirection: "column", gap: 2, pt: 2 }}>
        <TextField label="First name" value={form.firstName} onChange={set("firstName")} sx={{ mt: 1 }} />
        <TextField label="Last name" value={form.lastName} onChange={set("lastName")} />
        <TextField label="Email" value={form.email} onChange={set("email")} />
        <TextField label="Password" type="password" value={form.password} onChange={set("password")} />
        <Select value={form.role} onChange={set("role")}>
          {ROLES.map((r) => (
            <MenuItem key={r} value={r}>
              {r}
            </MenuItem>
          ))}
        </Select>
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          disabled={!form.email || !form.password || !form.firstName || create.isPending}
          onClick={() => create.mutate()}
        >
          Create
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function SetPasswordDialog({
  user,
  onClose,
}: {
  user: UserDto | null;
  onClose: () => void;
}) {
  const { showSuccess, showError } = useSnackbar();
  const [password, setPassword] = useState("");

  const save = useMutation({
    mutationFn: () =>
      api.put(`/api/users/${user!.id}/password`, { newPassword: password }),
    onSuccess: () => {
      showSuccess("Password updated.");
      setPassword("");
      onClose();
    },
    onError: (e: Error) => showError(e.message),
  });

  return (
    <Dialog open={!!user} onClose={onClose} fullWidth maxWidth="xs">
      <DialogTitle>Set password for {user?.email}</DialogTitle>
      <DialogContent>
        <TextField
          label="New password"
          type="password"
          fullWidth
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          sx={{ mt: 1 }}
        />
      </DialogContent>
      <DialogActions>
        <Button onClick={onClose}>Cancel</Button>
        <Button
          variant="contained"
          disabled={!password || save.isPending}
          onClick={() => save.mutate()}
        >
          Save
        </Button>
      </DialogActions>
    </Dialog>
  );
}

function UsersTab() {
  const qc = useQueryClient();
  const { user: me } = useAuth();
  const { showError } = useSnackbar();
  const [creating, setCreating] = useState(false);
  const [passwordUser, setPasswordUser] = useState<UserDto | null>(null);

  const { data: users, isLoading } = useQuery<UserDto[]>({
    queryKey: ["users"],
    queryFn: () => api.get("/api/users"),
  });

  const refresh = () => qc.invalidateQueries({ queryKey: ["users"] });

  const changeRole = useMutation({
    mutationFn: (v: { id: string; role: string }) =>
      api.put(`/api/users/${v.id}/role`, { role: v.role }),
    onSuccess: refresh,
    onError: (e: Error) => showError(e.message),
  });

  const toggleActive = useMutation({
    mutationFn: (u: UserDto) =>
      api.post(`/api/users/${u.id}/${u.isActive ? "deactivate" : "activate"}`, {}),
    onSuccess: refresh,
    onError: (e: Error) => showError(e.message),
  });

  return (
    <Box>
      <Toolbar disableGutters sx={{ mb: 1 }}>
        <Box sx={{ flexGrow: 1 }} />
        <Button variant="contained" onClick={() => setCreating(true)}>
          New user
        </Button>
      </Toolbar>
      {!isLoading && users && (
        <Table size="small">
          <TableHead>
            <TableRow>
              <TableCell>Name</TableCell>
              <TableCell>Email</TableCell>
              <TableCell>Role</TableCell>
              <TableCell>Status</TableCell>
              <TableCell align="right">Actions</TableCell>
            </TableRow>
          </TableHead>
          <TableBody>
            {users.map((u) => {
              const isMe = u.id === me?.id;
              return (
                <TableRow key={u.id}>
                  <TableCell>{`${u.firstName} ${u.lastName}`.trim()}</TableCell>
                  <TableCell>{u.email}</TableCell>
                  <TableCell>
                    <Select
                      size="small"
                      value={u.role}
                      disabled={isMe}
                      onChange={(e) =>
                        changeRole.mutate({ id: u.id, role: e.target.value })
                      }
                    >
                      {ROLES.map((r) => (
                        <MenuItem key={r} value={r}>
                          {r}
                        </MenuItem>
                      ))}
                    </Select>
                  </TableCell>
                  <TableCell>
                    <Chip
                      size="small"
                      label={u.isActive ? "Active" : "Deactivated"}
                      color={u.isActive ? "success" : "default"}
                    />
                  </TableCell>
                  <TableCell align="right">
                    <Button size="small" onClick={() => setPasswordUser(u)}>
                      Set password
                    </Button>
                    <Button
                      size="small"
                      disabled={isMe && u.isActive}
                      onClick={() => toggleActive.mutate(u)}
                    >
                      {u.isActive ? "Deactivate" : "Activate"}
                    </Button>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      )}
      <CreateUserDialog open={creating} onClose={() => setCreating(false)} />
      <SetPasswordDialog user={passwordUser} onClose={() => setPasswordUser(null)} />
    </Box>
  );
}

function GstTab() {
  const qc = useQueryClient();
  const { showSuccess, showError } = useSnackbar();
  const [percent, setPercent] = useState<string | null>(null);

  const { data } = useQuery<{ gstRate: number }>({
    queryKey: ["settings"],
    queryFn: () => api.get("/api/settings"),
  });

  const shown = percent ?? (data ? String(parseFloat((data.gstRate * 100).toFixed(2))) : "");

  const save = useMutation({
    mutationFn: () =>
      api.put("/api/settings/gst-rate", { gstRate: Number(shown) / 100 }),
    onSuccess: () => {
      showSuccess("GST rate updated.");
      setPercent(null);
      qc.invalidateQueries({ queryKey: ["settings"] });
      qc.invalidateQueries({ queryKey: ["sales"] });
    },
    onError: (e: Error) => showError(e.message),
  });

  const invalid = shown === "" || Number(shown) < 0 || Number(shown) > 100;

  return (
    <Box sx={{ maxWidth: 400, display: "flex", flexDirection: "column", gap: 2 }}>
      <Typography color="text.secondary">
        Selling Prices include GST. This rate is used to work out the GST in each Sale
        when it is completed. Completed Sales keep the rate they were made with.
      </Typography>
      <TextField
        label="GST rate (%)"
        type="number"
        value={shown}
        onChange={(e) => setPercent(e.target.value)}
        slotProps={{ htmlInput: { min: 0, max: 100, step: 0.01 } }}
      />
      <Button
        variant="contained"
        disabled={invalid || percent === null || save.isPending}
        onClick={() => save.mutate()}
      >
        Save
      </Button>
    </Box>
  );
}

function LowStockTab() {
  const qc = useQueryClient();
  const { showSuccess, showError } = useSnackbar();
  const [value, setValue] = useState<string | null>(null);

  const { data } = useQuery<{ lowStockThreshold: number }>({
    queryKey: ["settings"],
    queryFn: () => api.get("/api/settings"),
  });

  const shown = value ?? (data ? String(data.lowStockThreshold) : "");

  const save = useMutation({
    mutationFn: () =>
      api.put("/api/settings/low-stock-threshold", { lowStockThreshold: Number(shown) }),
    onSuccess: () => {
      showSuccess("Low stock threshold updated.");
      setValue(null);
      qc.invalidateQueries({ queryKey: ["settings"] });
      qc.invalidateQueries({ queryKey: ["reports"] });
    },
    onError: (e: Error) => showError(e.message),
  });

  const invalid = shown === "" || !Number.isInteger(Number(shown)) || Number(shown) < 0;

  return (
    <Box sx={{ maxWidth: 400, display: "flex", flexDirection: "column", gap: 2 }}>
      <Typography color="text.secondary">
        The Stock on Hand report flags a variant as Low Stock when its quantity at a
        Store is at or below this number. It applies to every variant.
      </Typography>
      <TextField
        label="Low stock threshold"
        type="number"
        value={shown}
        onChange={(e) => setValue(e.target.value)}
        slotProps={{ htmlInput: { min: 0, step: 1 } }}
      />
      <Button
        variant="contained"
        disabled={invalid || value === null || save.isPending}
        onClick={() => save.mutate()}
      >
        Save
      </Button>
    </Box>
  );
}

function CompanyTab() {
  const qc = useQueryClient();
  const { showSuccess, showError } = useSnackbar();
  const [name, setName] = useState<string | null>(null);
  const [address, setAddress] = useState<string | null>(null);

  const { data } = useQuery<{ companyName: string; companyAddress: string }>({
    queryKey: ["settings"],
    queryFn: () => api.get("/api/settings"),
  });

  const shownName = name ?? data?.companyName ?? "";
  const shownAddress = address ?? data?.companyAddress ?? "";

  const save = useMutation({
    mutationFn: () =>
      api.put("/api/settings/company", {
        companyName: shownName,
        companyAddress: shownAddress,
      }),
    onSuccess: () => {
      showSuccess("Company details updated.");
      setName(null);
      setAddress(null);
      qc.invalidateQueries({ queryKey: ["settings"] });
    },
    onError: (e: Error) => showError(e.message),
  });

  return (
    <Box sx={{ maxWidth: 400, display: "flex", flexDirection: "column", gap: 2 }}>
      <Typography color="text.secondary">
        Shown in the header of generated PDFs such as Purchase Orders.
      </Typography>
      <TextField
        label="Company name"
        value={shownName}
        onChange={(e) => setName(e.target.value)}
      />
      <TextField
        label="Address"
        multiline
        minRows={3}
        value={shownAddress}
        onChange={(e) => setAddress(e.target.value)}
      />
      <Button
        variant="contained"
        disabled={
          !shownName.trim() || (name === null && address === null) || save.isPending
        }
        onClick={() => save.mutate()}
      >
        Save
      </Button>
    </Box>
  );
}

export function SettingsPage() {
  const { user } = useAuth();
  const isAdmin = user?.roles.includes("Admin") ?? false;
  const [tab, setTab] = useState(0);

  return (
    <Box>
      <Toolbar disableGutters sx={{ mb: 1 }}>
        <Typography variant="h5">Settings</Typography>
      </Toolbar>
      <Tabs value={tab} onChange={(_, v) => setTab(v)} sx={{ mb: 3 }}>
        <Tab label="My account" />
        {isAdmin && <Tab label="Users" />}
        {isAdmin && <Tab label="GST" />}
        {isAdmin && <Tab label="Low stock" />}
        {isAdmin && <Tab label="Company" />}
      </Tabs>
      {tab === 0 && <MyAccountTab />}
      {tab === 1 && isAdmin && <UsersTab />}
      {tab === 2 && isAdmin && <GstTab />}
      {tab === 3 && isAdmin && <LowStockTab />}
      {tab === 4 && isAdmin && <CompanyTab />}
    </Box>
  );
}
