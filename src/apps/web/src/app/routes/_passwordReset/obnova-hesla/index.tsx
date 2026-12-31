import { useTranslation } from "react-i18next";

import { createFileRoute } from "@tanstack/react-router";
import AuthLayout from "@web/app/layouts/authLayout";
import PasswordReset from "@web/pages/passwordReset/PasswordReset";
import PasswordResetMissingToken from "@web/pages/passwordReset/PasswordResetMissingToken";

function PasswordResetRoute() {
  const { token } = Route.useRouteContext();
  const { t } = useTranslation("passwordReset");

  return (
    <AuthLayout
      header={t("passwordResetRoute.header")}
      description={t("passwordResetRoute.description")}
    >
      {token ? <PasswordReset token={token} /> : <PasswordResetMissingToken />}
    </AuthLayout>
  );
}

export const Route = createFileRoute("/_passwordReset/obnova-hesla/")({
  // The token is after `#`, so the browser does not send it to the server and its access log.
  beforeLoad: ({ location }) => ({ token: location.hash }),
  component: PasswordResetRoute,
});
