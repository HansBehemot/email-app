"use client";

import { useSession, signIn, signOut } from "next-auth/react";
import Image from "next/image";

export default function Navbar() {
  const { data: session } = useSession();

  return (
    <nav className="border-b border-gray-800 px-4 py-3 flex justify-between items-center">
      <span className="font-semibold text-white">Email App</span>

      <div className="flex items-center gap-3">
        {session ? (
          <>
            {session.user?.image && (
              <Image
                src={session.user.image}
                alt="avatar"
                width={28}
                height={28}
                className="rounded-full"
              />
            )}
            <span className="text-sm text-gray-400">{session.user?.name}</span>
            <button
              onClick={() => signOut()}
              className="text-sm text-gray-400 hover:text-white transition-colors"
            >
              Wyloguj
            </button>
          </>
        ) : (
          <button
            onClick={() => signIn("github")}
            className="text-sm bg-gray-800 hover:bg-gray-700 px-3 py-1.5 rounded-lg transition-colors"
          >
            Zaloguj przez GitHub
          </button>
        )}
      </div>
    </nav>
  );
}
