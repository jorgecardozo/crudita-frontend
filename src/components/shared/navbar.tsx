"use client";

import Image from "next/image";
import BySantander from "@/assets/icons/bySantander.svg";
import CruditaLogo from "@/assets/icons/crudita.svg";
import PowerIcon from "@/assets/icons/power.svg";
import UserIcon from "@/assets/icons/user.svg";
import { Typography } from "@/components/design-system/typography";
import { signOutAction } from "@/lib/auth/actions";
import type { SessionUser } from "@/lib/auth/session";

export function Navbar({ user }: { user: SessionUser | null }) {
  const handleSignOut = () => {
    void signOutAction();
  };

  return (
    <nav className="relative z-20 grid h-18 grid-cols-2 border-b-2 border-gray-300 bg-white px-6 py-4 lg:grid-cols-3">
      <div className="hidden lg:block" />

      <div className="flex items-center justify-start pt-1 lg:justify-center">
        <Image src={CruditaLogo} alt="Crudita" />
        <Image
          src={BySantander}
          alt="by Santander Consumer"
          className="ml-2 mt-1 hidden sm:block"
        />
      </div>

      <div className="flex items-center justify-end">
        {user && (
          <div className="flex">
            <div className="flex max-w-50 items-center overflow-hidden">
              <Image src={UserIcon} alt="Usuario" width={22} height={22} />
              <Typography
                variant="h4"
                component="span"
                className="ml-1 truncate"
              >
                {user.name}
              </Typography>
            </div>
          </div>
        )}

        <div className="flex w-10 justify-end">
          <Image
            src={PowerIcon}
            alt="Cerrar Sesión"
            title="Cerrar Sesión"
            className="cursor-pointer"
            onClick={handleSignOut}
            width={24}
            height={24}
          />
        </div>
      </div>
    </nav>
  );
}

export default Navbar;
