
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import Overview from "./Overview";
import Income from "./Income";
import Expenses from "./Expenses";

const BookkeepingPage = () => {
  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-semibold text-[#29251f]">
          Bookkeeping
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage your studio's finances and financial records.
        </p>
      </div>

      <Tabs defaultValue="overview" className="w-full">
        <div className="overflow-x-auto">
          <TabsList className="h-auto w-max min-w-full justify-start rounded-none border-b bg-transparent p-0">
            {[
              { value: "overview", label: "Overview" },
              { value: "income", label: "Income" },
              { value: "expenses", label: "Expenses" },
              { value: "transactions", label: "Transactions" },
              { value: "accounts", label: "Accounts" },
              { value: "vendors", label: "Vendors" },
              { value: "recurring-bills", label: "Recurring Bills" },
              { value: "budgets", label: "Budgets" },
              { value: "refunds", label: "Refunds" },
              { value: "reports", label: "Reports" },
              { value: "activity", label: "Activity History" },
            ].map((tab) => (
              <TabsTrigger
                key={tab.value}
                value={tab.value}
                className="rounded-none border-b-2 border-transparent px-4 py-3 text-sm data-[state=active]:border-[#29251f] data-[state=active]:bg-transparent data-[state=active]:font-semibold data-[state=active]:text-[#29251f]"
              >
                {tab.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <TabsContent value="overview" className="mt-6">
          <Overview/>
        </TabsContent>

        <TabsContent value="income" className="mt-6">
         <Income/>
        </TabsContent>

        <TabsContent value="expenses" className="mt-6">
         <Expenses/>
        </TabsContent>

        <TabsContent value="transactions" className="mt-6">
          {/* Transactions */}
        </TabsContent>

        <TabsContent value="accounts" className="mt-6">
          {/* Financial Accounts */}
        </TabsContent>

        <TabsContent value="vendors" className="mt-6">
          {/* Vendors */}
        </TabsContent>

        <TabsContent value="recurring-bills" className="mt-6">
          {/* Recurring Bills */}
        </TabsContent>

        <TabsContent value="budgets" className="mt-6">
          {/* Budgets */}
        </TabsContent>

        <TabsContent value="refunds" className="mt-6">
          {/* Refunds */}
        </TabsContent>

        <TabsContent value="reports" className="mt-6">
          {/* Reports */}
        </TabsContent>

        <TabsContent value="activity" className="mt-6">
          {/* Activity History */}
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default BookkeepingPage;
