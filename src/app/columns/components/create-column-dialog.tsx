"use client";

import { useState } from "react";
import { Loader2, Plus, AlertCircle } from "lucide-react";
import { api, type RouterInputs } from "@/trpc/react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/components/ui/native-select";
import { FIELD_GROUPS, PHASE_OPTIONS, type FieldDef } from "../fields";

type CreateInput = RouterInputs["columns"]["create"];
type FormState = Record<string, string | boolean>;

const buildInitialState = (): FormState => {
  const state: FormState = {};
  for (const group of FIELD_GROUPS) {
    for (const field of group.fields) {
      state[field.key] = field.type === "boolean" ? false : "";
    }
  }
  state.phase = "C18";
  return state;
};

/** Convert the string-based form state into the typed mutation payload. */
const toPayload = (state: FormState): { payload?: CreateInput; missing: string[] } => {
  const missing: string[] = [];
  const payload: Record<string, unknown> = {};

  for (const group of FIELD_GROUPS) {
    for (const field of group.fields) {
      const raw = state[field.key];

      if (field.type === "boolean") {
        payload[field.key] = Boolean(raw);
        continue;
      }

      const value = typeof raw === "string" ? raw.trim() : "";

      if (value === "") {
        if (field.required) missing.push(field.key);
        continue; // omit optional empties
      }

      if (field.type === "number") {
        const num = Number(value);
        if (Number.isNaN(num)) {
          missing.push(field.key);
          continue;
        }
        payload[field.key] = num;
      } else {
        payload[field.key] = value;
      }
    }
  }

  if (missing.length > 0) return { missing };
  return { payload: payload as CreateInput, missing };
};

interface CreateColumnDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onCreated: () => void;
}

const FieldInput = ({
  field,
  value,
  invalid,
  onChange,
}: {
  field: FieldDef;
  value: string | boolean;
  invalid: boolean;
  onChange: (value: string | boolean) => void;
}) => {
  if (field.type === "boolean") {
    return (
      <div className="flex h-9 items-center gap-2">
        <Switch
          id={field.key}
          checked={Boolean(value)}
          onCheckedChange={(checked) => onChange(checked)}
        />
        <span className="text-muted-foreground text-sm">
          {value ? "Yes" : "No"}
        </span>
      </div>
    );
  }

  if (field.key === "phase") {
    return (
      <NativeSelect
        id={field.key}
        value={String(value)}
        onChange={(e) => onChange(e.target.value)}
        className="w-full"
      >
        {PHASE_OPTIONS.map((p) => (
          <NativeSelectOption key={p} value={p}>
            {p}
          </NativeSelectOption>
        ))}
      </NativeSelect>
    );
  }

  return (
    <Input
      id={field.key}
      type={field.type === "number" ? "number" : "text"}
      step={field.step}
      value={String(value)}
      placeholder={field.placeholder}
      aria-invalid={invalid}
      onChange={(e) => onChange(e.target.value)}
    />
  );
};

const CreateColumnDialog = ({
  open,
  onOpenChange,
  onCreated,
}: CreateColumnDialogProps) => {
  const [form, setForm] = useState<FormState>(buildInitialState);
  const [missing, setMissing] = useState<string[]>([]);

  const create = api.columns.create.useMutation({
    onSuccess: () => {
      setForm(buildInitialState());
      setMissing([]);
      onCreated();
      onOpenChange(false);
    },
  });

  const update = (key: string, value: string | boolean) => {
    setForm((prev) => ({ ...prev, [key]: value }));
    if (missing.includes(key)) setMissing((m) => m.filter((k) => k !== key));
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const { payload, missing: missingKeys } = toPayload(form);
    if (!payload) {
      setMissing(missingKeys);
      return;
    }
    create.mutate(payload);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Add a new column</DialogTitle>
          <DialogDescription>
            Enter the column characteristics. Fields marked{" "}
            <span className="text-destructive">*</span> are required.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit} className="space-y-5">
          {FIELD_GROUPS.map((group) => (
            <fieldset key={group.title}>
              <legend className="text-muted-foreground mb-2 flex items-center gap-2 text-xs font-semibold tracking-wide uppercase">
                <group.icon size={14} className="text-primary" />
                {group.title}
              </legend>
              <div className="grid gap-3 sm:grid-cols-2">
                {group.fields.map((field) => (
                  <div key={field.key} className="space-y-1.5">
                    <Label htmlFor={field.key} className="text-xs">
                      {field.label}
                      {field.required && (
                        <span className="text-destructive">*</span>
                      )}
                      {field.unit && (
                        <span className="text-muted-foreground font-normal">
                          ({field.unit})
                        </span>
                      )}
                    </Label>
                    <FieldInput
                      field={field}
                      value={form[field.key] ?? ""}
                      invalid={missing.includes(field.key)}
                      onChange={(value) => update(field.key, value)}
                    />
                  </div>
                ))}
              </div>
            </fieldset>
          ))}

          {(create.isError || missing.length > 0) && (
            <div className="text-destructive bg-destructive/5 border-destructive/30 flex items-start gap-2 rounded-lg border p-3 text-sm">
              <AlertCircle size={16} className="mt-0.5 shrink-0" />
              <span>
                {create.error?.message ??
                  "Please complete all required fields with valid values."}
              </span>
            </div>
          )}

          <DialogFooter showCloseButton>
            <Button type="submit" disabled={create.isPending}>
              {create.isPending ? (
                <Loader2 size={16} className="animate-spin" />
              ) : (
                <Plus size={16} />
              )}
              Create column
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
};

export default CreateColumnDialog;
