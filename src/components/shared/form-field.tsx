"use client";

import type * as React from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { REQUIRED_FIELD_MARK } from "@/lib/ui-labels";
import { cn } from "@/lib/utils";

interface FormFieldProps {
  label: string;
  name: string;
  error?: string;
  required?: boolean;
  children?: React.ReactNode;
  className?: string;
}

export function FormField({
  label,
  name,
  error,
  required = false,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn("space-y-1.5", className)}>
      <Label htmlFor={name}>
        {label}
        {required && (
          <span aria-hidden="true" className="ml-1 text-destructive">
            {REQUIRED_FIELD_MARK}
          </span>
        )}
      </Label>
      {children}
      {error && <p className="text-xs text-destructive">{error}</p>}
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
  required = false,
  ...inputProps
}: FormInputProps) {
  return (
    <FormField
      label={label}
      name={name}
      error={error}
      required={required}
      className={containerClassName}
    >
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
