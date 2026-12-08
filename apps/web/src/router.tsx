import { createRouter } from "@tanstack/react-router";
import { RouteError, RouteNotFound, routerSearch } from "~/app";
import { routeTree } from "./routeTree.gen";

export function getRouter() {
  return createRouter({
    routeTree,
    parseSearch: (search) => routerSearch.parse(search),
    stringifySearch: (search) => routerSearch.stringify(search),
    scrollRestoration: true,
    defaultErrorComponent: RouteError,
    defaultNotFoundComponent: RouteNotFound,
  });
}
