import json
import sys
import tempfile
import threading
import unittest
from datetime import date, timedelta
from http.server import ThreadingHTTPServer
from pathlib import Path
from urllib.request import Request, urlopen
from urllib.error import HTTPError

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))
import app


class WorkspaceTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.database = Path(self.temp.name) / "test.sqlite3"
        app.initialize(self.database)

    def tearDown(self):
        self.temp.cleanup()

    def write(self, method, path, data):
        return app.write_record(self.database, method, path.split("/"), data)["id"]

    def test_seed_is_repeatable(self):
        before = app.snapshot(self.database)
        app.initialize(self.database)
        self.assertEqual(before, app.snapshot(self.database))
        self.assertEqual(len(before["centers"]), 4)

    def test_donor_booking_and_history(self):
        donor = self.write("POST", "donors", {"name":"Demo D.", "city":"Chennai", "blood_group":"O+"})
        booking = {"donor_id":donor, "center_id":1, "day":str(date.today()+timedelta(days=2)), "time":"10:30"}
        appointment = self.write("POST", "appointments", booking)
        with self.assertRaisesRegex(ValueError, "already"):
            self.write("POST", "appointments", booking)
        self.write("PATCH", f"appointments/{appointment}", {"status":"Completed"})
        records = app.snapshot(self.database)["appointments"]
        self.assertEqual(next(r for r in records if r["id"] == appointment)["status"], "Completed")
        with self.assertRaises(ValueError):
            self.write("PATCH", f"appointments/{appointment}", {"status":"Cancelled"})

    def test_recipient_request_lifecycle(self):
        recipient = self.write("POST", "recipients", {"label":"Case TEST", "city":"Chennai", "hospital":"Demo Hospital"})
        request = self.write("POST", "requests", {"recipient_id":recipient, "hospital":"Demo Hospital",
                             "city":"Chennai", "blood_group":"B+", "units":2})
        self.write("PATCH", f"requests/{request}", {"status":"Fulfilled"})
        row = next(r for r in app.snapshot(self.database)["requests"] if r["id"] == request)
        self.assertEqual((row["recipient_id"], row["status"]), (recipient, "Fulfilled"))

    def test_invalid_workflow_inputs(self):
        with self.assertRaises(ValueError):
            self.write("POST", "donors", {"name":"", "city":"Chennai", "blood_group":"O+"})
        with self.assertRaises(ValueError):
            self.write("POST", "requests", {"hospital":"Demo", "city":"Chennai", "blood_group":"O+", "units":0})
        with self.assertRaises(ValueError):
            self.write("POST", "appointments", {"donor_id":1, "center_id":1, "day":"2000-01-01", "time":"10:00"})

    def test_http_form_round_trip(self):
        handler = type("TestHandler", (app.Handler,), {"database":self.database})
        server = ThreadingHTTPServer(("127.0.0.1", 0), handler)
        thread = threading.Thread(target=server.serve_forever, daemon=True)
        thread.start()
        base = f"http://127.0.0.1:{server.server_port}"
        try:
            with urlopen(base + "/") as response:
                self.assertIn(b"Life Savers", response.read())
            payload = json.dumps({"name":"Test Donor", "city":"Chennai", "blood_group":"A+"}).encode()
            req = Request(base + "/api/donors", data=payload, method="POST", headers={"Content-Type":"application/json"})
            with urlopen(req) as response:
                self.assertEqual(response.status, 201)
            with urlopen(base + "/api/state") as response:
                self.assertTrue(any(d["name"] == "Test Donor" for d in json.load(response)["donors"]))
            bad = Request(base + "/api/donors", data=b"{}", method="POST")
            with self.assertRaises(HTTPError) as error:
                urlopen(bad)
            self.assertEqual(error.exception.code, 400)
        finally:
            server.shutdown()
            server.server_close()
            thread.join()


if __name__ == "__main__":
    unittest.main()
