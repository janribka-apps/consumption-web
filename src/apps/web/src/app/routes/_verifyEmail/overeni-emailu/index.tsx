import { useTranslation } from "react-i18next";

import { createFileRoute } from "@tanstack/react-router";
import AuthLayout from "@web/app/layouts/authLayout";
import VerifyEmail from "@web/pages/verifyEmail/VerifyEmail";
import VerifyEmailMissingToken from "@web/pages/verifyEmail/VerifyEmailMissingToken";

function VerifyEmailRoute() {
  const { token } = Route.useRouteContext();
  const { t } = useTranslation("verifyEmail");

  return (
    <AuthLayout
      header={t("verifyEmailRoute.header")}
      description={t("verifyEmailRoute.description")}
    >
      {token ? <VerifyEmail token={token} /> : <VerifyEmailMissingToken />}
    </AuthLayout>
  );
}

export const Route = createFileRoute("/_verifyEmail/overeni-emailu/")({
  // The token is after `#`, so the browser does not send it to the server and its access log.
  beforeLoad: ({ location }) => ({ token: location.hash }),
  component: VerifyEmailRoute,
});
