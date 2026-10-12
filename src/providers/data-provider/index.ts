
"use client";

import dataProviderSimpleRest from "@refinedev/simple-rest";
import type { DataProvider } from "@refinedev/core";

const API_URL =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:3001";

const simpleRestProvider = dataProviderSimpleRest(API_URL);

export const dataProvider = {
  ...simpleRestProvider,

  getList: async (params: any) => {
    if (params.resource === "users") {
      const result = await simpleRestProvider.getList({
        ...params,
        resource: "api/v1/admin/users",
      });
      return result;
    }

    return simpleRestProvider.getList(params);
  },
} as DataProvider;
