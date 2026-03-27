
"use client";

import * as React from "react";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface FormFieldProps {
  label: string;
  name: string;
  error?: string;
  children?: React.ReactNode;
  className?: string;
}

export function FormField({
  label,
  name,
  error,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={name}>{label}</Label>
      {children}
      {error && (
        <p className="text-xs text-destructive">{error}</p>
      )}
    </div>
  );
}

interface FormInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label: string;
  name: string;
  error?: string;
  containerClassName?: string;
}

export function FormInput({
  label,
  name,
  error,
  containerClassName,
  className,
  ...inputProps
}: FormInputProps) {
  return (
    <FormField label={label} name={name} error={error} className={containerClassName}>
      <Input
        id={name}
        name={name}
        aria-invalid={!!error}
        className={cn(error && "border-destructive", className)}
        {...inputProps}
      />
    </FormField>
  );
}




